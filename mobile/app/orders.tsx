
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "../src/lib/firebase";

export default function OrdersScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const user = auth.currentUser;

        if (!user) {
          setOrders([]);
          return;
        }

        const q = query(
          collection(db, "orders"),
          where("userId", "==", user.uid)
        );

        const snapshot = await getDocs(q);

        const orderList: any[] = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        orderList.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setOrders(orderList);
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087E8B" />
        <Text>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Orders</Text>

      {orders.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.empty}>No orders found.</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={styles.buttonText}>Continue Shopping</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.orderId}>
                Order ID: {item.id}
              </Text>

              <Text style={styles.detail}>
                Date:{" "}
                {item.createdAt?.toDate
                  ? item.createdAt.toDate().toLocaleDateString()
                  : "Just now"}
              </Text>

              <Text style={styles.detail}>
                Items: {item.items?.length || 0}
              </Text>

              <Text style={styles.detail}>
                Total: ₹{item.totalAmount}
              </Text>

              <Text style={styles.detail}>
                Payment: {item.paymentMethod || "N/A"}
              </Text>

              <Text style={styles.detail}>
                Payment Status: {item.paymentStatus || "Pending"}
              </Text>

              <Text style={styles.status}>
                Order Status: {item.orderStatus || "Placed"}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
    padding: 16,
  },
  heading: {
    fontSize: 25,
    fontWeight: "bold",
    marginBottom: 18,
    color: "#12343B",
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
  },
  orderId: {
    fontWeight: "bold",
    fontSize: 13,
    marginBottom: 10,
    color: "#087E8B",
  },
  detail: {
    fontSize: 14,
    marginBottom: 7,
    color: "#333333",
  },
  status: {
    marginTop: 6,
    fontWeight: "bold",
    color: "#087E8B",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  empty: {
    fontSize: 16,
    color: "#666666",
  },
  button: {
    backgroundColor: "#087E8B",
    padding: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
