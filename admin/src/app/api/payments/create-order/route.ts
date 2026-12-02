
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const body = await request.json();

    const { items, customerName, phone, address, city, pincode } = body;

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      !customerName?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !/^[6-9]\d{9}$/.test(phone) ||
      !/^\d{6}$/.test(pincode)
    ) {
      return NextResponse.json(
        { error: "Invalid order or delivery details" },
        { status: 400 }
      );
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const productId = item.productId;
      const quantity = Number(item.quantity);

      if (
        typeof productId !== "string" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 100
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity" },
          { status: 400 }
        );
      }

      const productDoc = await adminDb
        .collection("products")
        .doc(productId)
        .get();

      if (!productDoc.exists) {
        return NextResponse.json(
          { error: `Product ${productId} not found` },
          { status: 404 }
        );
      }

      const product = productDoc.data()!;

      if (
        product.isActive !== true ||
        quantity > Number(product.stock)
      ) {
        return NextResponse.json(
          { error: `${product.name} is unavailable or out of stock` },
          { status: 400 }
        );
      }

      const unitPrice = Number(product.retailPrice);

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return NextResponse.json(
          { error: "Invalid product price" },
          { status: 400 }
        );
      }

      const subtotal = unitPrice * quantity;
      totalAmount += subtotal;

      orderItems.push({
        productId,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice,
        subtotal,
      });
    }

    const amountPaise = Math.round(totalAmount * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount" },
        { status: 400 }
      );
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `califnco_${Date.now()}`,
    });

    const orderRef = await adminDb.collection("orders").add({
      userId: decodedToken.uid,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      items: orderItems,
      totalAmount,
      orderStatus: "placed",
      paymentMethod: "Razorpay",
      paymentStatus: "pending",
      razorpayOrderId: razorpayOrder.id,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      orderDocId: orderRef.id,
      amount: amountPaise,
      currency: "INR",
    });
  } catch (error) {
    console.error("Razorpay create-order error:", error);

    return NextResponse.json(
      { error: "Unable to create payment order" },
      { status: 500 }
    );
  }
}
