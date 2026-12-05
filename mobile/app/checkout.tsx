
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useCartStore } from "../src/store/cartStore";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../src/lib/firebase";
import RazorpayCheckout from "react-native-razorpay";

const API_URL = process.env.EXPO_PUBLIC_ADMIN_API_URL;

async function parseApiResponse(response: Response, endpoint: string) {
  const text = await response.text();

  let data: any = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `${endpoint}: Invalid response (HTTP ${response.status}): ${text.slice(0, 300) || "Empty response"}`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || `${endpoint} failed (HTTP ${response.status})`
    );
  }

  return data;
}

export default function CheckoutScreen() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.retailPrice * item.quantity,
    0
  );

  const validateCheckout = () => {
    if (
      !name.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !pincode.trim()
    ) {
      Alert.alert("Missing details", "Please complete all delivery fields.");
      return false;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert("Invalid phone", "Enter a valid 10-digit mobile number.");
      return false;
    }

    if (!/^\d{6}$/.test(pincode)) {
      Alert.alert("Invalid PIN code", "Enter a valid 6-digit PIN code.");
      return false;
    }

    if (items.length === 0) {
      Alert.alert("Empty cart", "Please add products first.");
      return false;
    }

    if (!auth.currentUser) {
      Alert.alert("Login required", "Please sign in before placing an order.");
      return false;
    }

    const insufficientStock = items.find(
      (item) =>
        item.quantity <= 0 ||
        item.quantity > item.product.stock
    );

    if (insufficientStock) {
      Alert.alert(
        "Stock unavailable",
        `${insufficientStock.product.name} has insufficient stock.`
      );
      return false;
    }

    return true;
  };

  // Existing Cash on Delivery flow
  const handleContinue = async () => {
    if (!validateCheckout()) return;

    try {
      setPlacingOrder(true);

      const orderItems = items.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        sku: item.product.sku,
        quantity: item.quantity,
        unitPrice: item.product.retailPrice,
        subtotal: item.product.retailPrice * item.quantity,
      }));

      const order = {
        userId: auth.currentUser!.uid,
        customerName: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        items: orderItems,
        totalAmount,
        orderStatus: "placed",
        paymentMethod: "Cash on Delivery",
        paymentStatus: "pending",
        createdAt: serverTimestamp(),
      };

      const orderRef = await addDoc(collection(db, "orders"), order);

      useCartStore.getState().clearCart();

      Alert.alert(
        "Order placed successfully!",
        `Your order ID is:\n${orderRef.id}`,
        [
          {
            text: "Continue Shopping",
            onPress: () => router.replace("/(tabs)"),
          },
        ]
      );
    } catch (error) {
      console.error("COD order error:", error);
      Alert.alert("Order failed", "Unable to place your order. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  };

  // Razorpay online payment flow
  const handleRazorpayPayment = async () => {
    if (!validateCheckout()) return;

    if (!API_URL) {
      Alert.alert("Configuration error", "Payment server URL is missing.");
      return;
    }

    try {
      setPlacingOrder(true);

      const user = auth.currentUser!;
      const token = await user.getIdToken();

      // Create Razorpay order securely on the backend.
      const createResponse = await fetch(
        `${API_URL}/api/payments/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            customerName: name.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            pincode: pincode.trim(),
            items: items.map((item) => ({
              productId: item.product.id,
              quantity: item.quantity,
            })),
          }),
        }
      );

      const orderData = await parseApiResponse(
        createResponse,
        "Create Order API"
      );

      // Open Razorpay's native checkout.
      const paymentResult = await RazorpayCheckout.open({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Califnco",
        description: "Water purifier products",
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: name.trim(),
          contact: phone.trim(),
          email: user.email || "",
        },
        theme: {
          color: "#087E8B",
        },
      });

      // Verify payment signature on the backend.
      const verifyResponse = await fetch(
        `${API_URL}/api/payments/verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderDocId: orderData.orderDocId,
            razorpay_order_id: paymentResult.razorpay_order_id,
            razorpay_payment_id: paymentResult.razorpay_payment_id,
            razorpay_signature: paymentResult.razorpay_signature,
          }),
        }
      );

      const verifyData = await parseApiResponse(
        verifyResponse,
        "Verify Payment API"
      );

      if (!verifyData.success) {
        throw new Error(verifyData.error || "Payment verification failed.");
      }

      // Clear cart only after server-side payment verification.
      useCartStore.getState().clearCart();

      Alert.alert(
        "Payment successful!",
        `Your order ID is:\n${orderData.orderDocId}`,
        [
          {
            text: "Continue Shopping",
            onPress: () => router.replace("/(tabs)"),
          },
        ]
      );
    } catch (error: any) {
      console.error("Razorpay payment error:", error);

      const message =
        error?.description ||
        error?.message ||
        "Payment could not be completed.";

      Alert.alert("Payment not completed", message);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.title}>Your cart is empty</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={styles.buttonText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.back}>← Back to Cart</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Checkout</Text>
      <Text style={styles.subtitle}>Delivery Information</Text>

      <Text style={styles.label}>Full Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your full name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Mobile Number</Text>
      <TextInput
        style={styles.input}
        placeholder="10-digit mobile number"
        keyboardType="phone-pad"
        maxLength={10}
        value={phone}
        onChangeText={setPhone}
      />

      <Text style={styles.label}>Delivery Address</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="House number, street, area"
        multiline
        value={address}
        onChangeText={setAddress}
      />

      <Text style={styles.label}>City</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter city"
        value={city}
        onChangeText={setCity}
      />

      <Text style={styles.label}>PIN Code</Text>
      <TextInput
        style={styles.input}
        placeholder="6-digit PIN code"
        keyboardType="number-pad"
        maxLength={6}
        value={pincode}
        onChangeText={setPincode}
      />

      <Text style={styles.subtitle}>Order Summary</Text>

      {items.map((item) => (
        <View key={item.product.id} style={styles.summaryRow}>
          <Text style={styles.productName}>
            {item.product.name} × {item.quantity}
          </Text>
          <Text style={styles.amount}>
            ₹{(item.product.retailPrice * item.quantity).toLocaleString("en-IN")}
          </Text>
        </View>
      ))}

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Amount</Text>
        <Text style={styles.totalAmount}>
          ₹{totalAmount.toLocaleString("en-IN")}
        </Text>
      </View>

      <Text style={styles.subtitle}>Payment Method</Text>

      <TouchableOpacity
        style={[styles.button, styles.onlineButton]}
        onPress={handleRazorpayPayment}
        disabled={placingOrder}
      >
        <Text style={styles.buttonText}>
          {placingOrder ? "Processing..." : "Pay Online (Razorpay)"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.codButton]}
        onPress={handleContinue}
        disabled={placingOrder}
      >
        <Text style={styles.buttonText}>
          {placingOrder ? "Processing..." : "Place Order (Cash on Delivery)"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
    padding: 20,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  back: {
    color: "#087E8B",
    fontSize: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#172B35",
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#172B35",
    marginTop: 20,
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#34444D",
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE4E8",
    borderRadius: 9,
    padding: 14,
    fontSize: 15,
    marginBottom: 16,
  },
  multiline: {
    minHeight: 85,
    textAlignVertical: "top",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 12,
  },
  productName: {
    flex: 1,
    color: "#59666D",
  },
  amount: {
    fontWeight: "600",
    color: "#172B35",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#DCE4E8",
    paddingTop: 18,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "bold",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#087E8B",
  },
  button: {
    padding: 17,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  onlineButton: {
    backgroundColor: "#087E8B",
  },
  codButton: {
    backgroundColor: "#34444D",
    marginBottom: 35,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});
