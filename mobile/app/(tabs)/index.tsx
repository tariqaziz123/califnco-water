
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";

import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Product } from "../../src/types/product";
import { subscribeToProducts } from "../../src/services/productService";
import { auth, db } from "../../src/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

const categories = [
  "All",
  "Purifiers",
  "Dispensers",
  "Pumps",
  "Filters",
  "Spare Parts",
];

const formatPrice = (price: number) =>
  `₹${price.toLocaleString("en-IN")}`;

export default function HomeScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("customer");
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribeProducts = subscribeToProducts(
      (data) => {
        setProducts(data);
        setLoading(false);
      },
      (error) => {
        console.error("Product loading failed:", error);
        setLoading(false);
      }
    );

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user) {
          setRole("customer");
          return;
        }

        try {
          const userRef = doc(db, "users", user.uid);
          const userSnapshot = await getDoc(userRef);

          if (userSnapshot.exists()) {
            const profile = userSnapshot.data();

            setRole(
              profile.role === "dealer" && profile.isApproved === true
                ? "dealer"
                : "customer"
            );
          }
        } catch (error) {
          console.error("Profile loading failed:", error);
        }
      }
    );

    return () => {
      unsubscribeProducts();
      unsubscribeAuth();
    };
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" ||
        product.category === selectedCategory;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  const renderProduct = ({ item }: { item: Product }) => {
    const price =
      role === "dealer"
        ? item.wholesalePrice
        : item.retailPrice;

    return (
      <TouchableOpacity onPress={() =>
        router.push({
          pathname: "/product/[id]",
          params: { id: item.id },
        })
      } style={styles.productCard} activeOpacity={0.85}>
        <View style={styles.imageContainer}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.placeholderText}>CALIFNCO</Text>
              <Text style={styles.placeholderCategory}>
                {item.category}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.productInfo}>
          <Text style={styles.categoryLabel}>
            {item.category}
          </Text>

          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>

          <Text style={styles.sku}>SKU: {item.sku}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              {formatPrice(price)}
            </Text>

            {role === "dealer" && (
              <Text style={styles.dealerLabel}>DEALER</Text>
            )}
          </View>

          <Text style={styles.stock}>
            {item.stock > 0 ? "In Stock" : "Out of Stock"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>CALIFNCO</Text>
          <Text style={styles.tagline}>
            Pure Water. Better Living.
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <TouchableOpacity
            style={{
              backgroundColor: "#087E8B",
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 10,
            }}
            onPress={() => router.push("/login")}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "bold", fontSize: 12 }}>
              Sign In
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => router.push("/cart")}
          >
            <Text style={styles.cartIcon}>🛒</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => router.push("/orders")}
        style={{
          backgroundColor: "#087E8B",
          padding: 14,
          borderRadius: 10,
          margin: 16,
        }}
      >
        <Text style={{ color: "white", fontWeight: "bold" }}>
          My Orders
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.push("/service")}
        style={{
          backgroundColor: "#087E8B",
          padding: 14,
          borderRadius: 10,
          margin: 16,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
          Book a Service
        </Text>
      </TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>
            Clean Water,{`\n`}Healthy Living.
          </Text>

          <Text style={styles.heroSubtitle}>
            Discover reliable water purification solutions.
          </Text>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Search purifiers, filters, pumps..."
          placeholderTextColor="#8A94A6"
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.categoryButton,
                selectedCategory === category &&
                styles.selectedCategory,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category &&
                  styles.selectedCategoryText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Our Products</Text>
          <Text style={styles.productCount}>
            {filteredProducts.length} products
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#1264D8" />
        ) : filteredProducts.length === 0 ? (
          <Text style={styles.emptyText}>
            No products found.
          </Text>
        ) : (
          <FlatList
            data={filteredProducts}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={styles.productRow}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8FC",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    fontSize: 23,
    fontWeight: "900",
    color: "#1459B8",
    letterSpacing: 2,
  },
  tagline: {
    color: "#8490A3",
    fontSize: 11,
  },
  cartButton: {
    backgroundColor: "#EDF4FF",
    padding: 12,
    borderRadius: 14,
  },
  cartIcon: {
    fontSize: 20,
  },
  content: {
    padding: 16,
    paddingBottom: 35,
  },
  hero: {
    backgroundColor: "#1459B8",
    borderRadius: 20,
    padding: 23,
    marginBottom: 18,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "800",
    lineHeight: 34,
  },
  heroSubtitle: {
    color: "#DCEAFF",
    fontSize: 13,
    marginTop: 9,
    lineHeight: 19,
  },
  searchInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 14,
    marginBottom: 23,
    color: "#172033",
    borderWidth: 1,
    borderColor: "#E5EAF2",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172033",
  },
  categoryList: {
    gap: 9,
    paddingBottom: 22,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 25,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EAF2",
  },
  selectedCategory: {
    backgroundColor: "#1459B8",
    borderColor: "#1459B8",
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#536078",
  },
  selectedCategoryText: {
    color: "#FFFFFF",
  },
  productCount: {
    color: "#8490A3",
    fontSize: 12,
  },
  productRow: {
    gap: 12,
    marginBottom: 13,
  },
  productCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E9EDF4",
  },
  imageContainer: {
    height: 135,
    backgroundColor: "#F2F6FC",
    justifyContent: "center",
    alignItems: "center",
  },
  productImage: {
    width: "90%",
    height: "90%",
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontSize: 17,
    fontWeight: "900",
    color: "#1459B8",
    letterSpacing: 1,
  },
  placeholderCategory: {
    fontSize: 11,
    color: "#8290A6",
    marginTop: 5,
  },
  productInfo: {
    padding: 11,
  },
  categoryLabel: {
    color: "#1459B8",
    fontSize: 10,
    fontWeight: "700",
  },
  productName: {
    color: "#172033",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 6,
    minHeight: 34,
  },
  sku: {
    fontSize: 10,
    color: "#8A94A6",
    marginTop: 5,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 9,
  },
  price: {
    color: "#1459B8",
    fontSize: 16,
    fontWeight: "800",
  },
  dealerLabel: {
    fontSize: 8,
    color: "#15803D",
    fontWeight: "800",
  },
  stock: {
    color: "#16A34A",
    fontSize: 10,
    marginTop: 5,
  },
  emptyText: {
    textAlign: "center",
    color: "#8490A3",
    padding: 30,
  },
});
