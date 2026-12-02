
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../src/lib/firebase";
import { useCartStore } from "../src/store/cartStore";

export default function CartScreen() {
  const router = useRouter();

  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeFromCart = useCartStore((state) => state.removeFromCart);

  const [isDealer, setIsDealer] = useState(false);

  useEffect(() => {
    async function checkDealer() {
      if (!auth.currentUser) return;

      try {
        const userSnapshot = await getDoc(
          doc(db, "users", auth.currentUser.uid)
        );

        if (userSnapshot.exists()) {
          const user = userSnapshot.data();
          setIsDealer(
            user.role === "dealer" && user.isApproved === true
          );
        }
      } catch (error) {
        console.error("Dealer verification error:", error);
      }
    }

    checkDealer();
  }, []);

  const getPrice = (product: (typeof items)[number]["product"]) =>
    isDealer ? product.wholesalePrice : product.retailPrice;

  const totalItems = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalAmount = items.reduce(
    (sum, item) => sum + getPrice(item.product) * item.quantity,
    0
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Cart</Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>
            Add some products to get started.
          </Text>

          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.buttonText}>Continue Shopping</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.content}>
          <Text style={styles.itemCount}>
            {totalItems} item(s) in your cart
          </Text>

          {items.map((item) => {
            const price = getPrice(item.product);

            return (
              <View key={item.product.id} style={styles.card}>
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.sku}>
                    SKU: {item.product.sku}
                  </Text>
                  <Text style={styles.price}>
                    ₹{price.toLocaleString("en-IN")} each
                  </Text>
                </View>

                <View style={styles.quantityRow}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() =>
                      updateQuantity(
                        item.product.id,
                        item.quantity - 1
                      )
                    }
                  >
                    <Text style={styles.quantityButtonText}>−</Text>
                  </TouchableOpacity>

                  <Text style={styles.quantity}>
                    {item.quantity}
                  </Text>

                  <TouchableOpacity
                    style={styles.quantityButton}
                    disabled={item.quantity >= item.product.stock}
                    onPress={() => {
                      if (item.quantity < item.product.stock) {
                        updateQuantity(
                          item.product.id,
                          item.quantity + 1
                        );
                      }
                    }}
                  >
                    <Text style={styles.quantityButtonText}>+</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.subtotal}>
                  ₹{(price * item.quantity).toLocaleString("en-IN")}
                </Text>

                <TouchableOpacity
                  onPress={() => removeFromCart(item.product.id)}
                >
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>Order Summary</Text>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total items</Text>
              <Text style={styles.totalValue}>{totalItems}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total amount</Text>
              <Text style={styles.grandTotal}>
                ₹{totalAmount.toLocaleString("en-IN")}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => router.push("/checkout")}
            >
              <Text style={styles.buttonText}>
                Proceed to Checkout
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
  },
  header: {
    padding: 20,
    backgroundColor: "#FFFFFF",
  },
  backText: {
    color: "#087E8B",
    fontSize: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#172B35",
    marginTop: 14,
  },
  content: {
    padding: 16,
  },
  itemCount: {
    fontSize: 15,
    color: "#59666D",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  productInfo: {
    marginBottom: 12,
  },
  productName: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#172B35",
  },
  sku: {
    fontSize: 12,
    color: "#77858D",
    marginTop: 5,
  },
  price: {
    color: "#087E8B",
    fontWeight: "600",
    marginTop: 8,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 8,
  },
  quantityButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#EAF3F5",
    justifyContent: "center",
    alignItems: "center",
  },
  quantityButtonText: {
    fontSize: 21,
    color: "#087E8B",
    fontWeight: "bold",
  },
  quantity: {
    fontSize: 16,
    fontWeight: "bold",
  },
  subtotal: {
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 14,
    color: "#172B35",
  },
  removeText: {
    color: "#D04444",
    marginTop: 10,
    fontWeight: "600",
  },
  summary: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginTop: 12,
    marginBottom: 30,
  },
  summaryTitle: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 18,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  totalLabel: {
    fontSize: 15,
    color: "#59666D",
  },
  totalValue: {
    fontWeight: "600",
  },
  grandTotal: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#087E8B",
  },
  checkoutButton: {
    backgroundColor: "#087E8B",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: "center",
    padding: 40,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#172B35",
  },
  emptyText: {
    color: "#77858D",
    marginTop: 10,
    textAlign: "center",
  },
  shopButton: {
    backgroundColor: "#087E8B",
    padding: 15,
    borderRadius: 10,
    marginTop: 22,
  },
});
