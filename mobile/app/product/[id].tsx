
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    Image,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";

import { db, auth } from "../../src/lib/firebase";
import { Product } from "../../src/types/product";
import { useCartStore } from "../../src/store/cartStore";

export default function ProductDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [isDealer, setIsDealer] = useState(false);

    const addToCart = useCartStore((state) => state.addToCart);

    useEffect(() => {
        async function loadProduct() {
            try {
                const productRef = doc(db, "products", id);
                const productSnapshot = await getDoc(productRef);

                if (!productSnapshot.exists()) {
                    Alert.alert("Not found", "This product is unavailable.");
                    return;
                }

                const data = {
                    id: productSnapshot.id,
                    ...productSnapshot.data(),
                } as Product;

                setProduct(data);

                if (auth.currentUser) {
                    const userSnapshot = await getDoc(
                        doc(db, "users", auth.currentUser.uid)
                    );

                    if (userSnapshot.exists()) {
                        const userData = userSnapshot.data();
                        setIsDealer(
                            userData.role === "dealer" &&
                            userData.isApproved === true
                        );
                    }
                }
            } catch (error) {
                console.error("Product loading error:", error);
                Alert.alert("Error", "Unable to load product details.");
            } finally {
                setLoading(false);
            }
        }

        if (id) {
            loadProduct();
        }
    }, [id]);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#087E8B" />
                <Text>Loading product...</Text>
            </View>
        );
    }

    if (!product) {
        return (
            <View style={styles.center}>
                <Text>Product not found.</Text>
                <TouchableOpacity onPress={() => router.back()}>
                    <Text style={styles.backText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const price = isDealer
        ? product.wholesalePrice
        : product.retailPrice;

    return (
        <ScrollView style={styles.container}>
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
            >
                <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            {product.imageUrl ? (
                <Image
                    source={{ uri: product.imageUrl }}
                    style={styles.image}
                    resizeMode="contain"
                />
            ) : (
                <View style={styles.placeholder}>
                    <Text style={styles.placeholderText}>
                        {product.name}
                    </Text>
                </View>
            )}

            <View style={styles.content}>
                <Text style={styles.category}>{product.category}</Text>
                <Text style={styles.name}>{product.name}</Text>
                <Text style={styles.sku}>SKU: {product.sku}</Text>

                <Text style={styles.price}>
                    ₹{price?.toLocaleString("en-IN")}
                </Text>

                <Text style={styles.stock}>
                    {product.stock > 0
                        ? `${product.stock} units available`
                        : "Out of stock"}
                </Text>

                <Text style={styles.heading}>Description</Text>
                <Text style={styles.description}>
                    {product.description || "No description available."}
                </Text>

                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => {
                        addToCart(product);

                        Alert.alert(
                            "Added to Cart",
                            `${product.name} has been added to your cart.`
                        );
                    }}
                >
                    <Text style={styles.addButtonText}>Add to Cart</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => router.push("/cart")}
                >
                    <Text style={styles.addButtonText}>View Cart</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 12,
    },
    backButton: {
        padding: 18,
    },
    backText: {
        color: "#087E8B",
        fontSize: 16,
        fontWeight: "600",
    },
    image: {
        width: "100%",
        height: 280,
        backgroundColor: "#F5F8FA",
    },
    placeholder: {
        height: 280,
        backgroundColor: "#EAF3F5",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    placeholderText: {
        color: "#087E8B",
        fontSize: 20,
        fontWeight: "600",
        textAlign: "center",
    },
    content: {
        padding: 20,
    },
    category: {
        color: "#087E8B",
        fontSize: 14,
        fontWeight: "600",
    },
    name: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#172B35",
        marginTop: 8,
    },
    sku: {
        color: "#77858D",
        marginTop: 6,
    },
    price: {
        fontSize: 26,
        fontWeight: "bold",
        color: "#087E8B",
        marginTop: 18,
    },
    stock: {
        color: "#25834A",
        marginTop: 8,
    },
    heading: {
        fontSize: 18,
        fontWeight: "bold",
        marginTop: 24,
        marginBottom: 8,
    },
    description: {
        fontSize: 15,
        color: "#59666D",
        lineHeight: 23,
    },
    addButton: {
        backgroundColor: "#087E8B",
        padding: 16,
        borderRadius: 10,
        alignItems: "center",
        marginTop: 28,
        marginBottom: 30,
    },
    disabledButton: {
        backgroundColor: "#9AA5AA",
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "bold",
    },
});
