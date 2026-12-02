
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";

import { useRouter } from "expo-router";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";

import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../src/lib/firebase";

export default function LoginScreen() {
  const router = useRouter();

  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Required", "Enter your email and password.");
      return;
    }

    if (isSignup && !name.trim()) {
      Alert.alert("Required", "Enter your full name.");
      return;
    }

    try {
      setLoading(true);

      if (isSignup) {
        const result = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await setDoc(doc(db, "users", result.user.uid), {
          name: name.trim(),
          email: email.trim(),
          role: "customer",
          isApproved: true,
          createdAt: serverTimestamp(),
        });
      } else {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
      }

      Alert.alert("Success", "You are now signed in.");

      router.replace("/(tabs)");
    } catch (error: any) {
      console.error("Authentication error:", error);

      Alert.alert(
        "Authentication failed",
        error.message || "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>CALIFNCO</Text>
      <Text style={styles.title}>
        {isSignup ? "Create Account" : "Welcome Back"}
      </Text>

      <Text style={styles.subtitle}>
        {isSignup
          ? "Register to start shopping"
          : "Sign in to your account"}
      </Text>

      {isSignup && (
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleAuth}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {isSignup ? "Create Account" : "Sign In"}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setIsSignup(!isSignup)}
        style={styles.switchButton}
      >
        <Text style={styles.switchText}>
          {isSignup
            ? "Already have an account? Sign In"
            : "New customer? Create an Account"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
    backgroundColor: "#F5F8FA",
  },
  brand: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#087E8B",
    textAlign: "center",
    marginBottom: 25,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#172B35",
  },
  subtitle: {
    color: "#77858D",
    marginTop: 8,
    marginBottom: 25,
  },
  input: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#DCE4E8",
  },
  button: {
    backgroundColor: "#087E8B",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  switchButton: {
    marginTop: 22,
    alignItems: "center",
  },
  switchText: {
    color: "#087E8B",
    fontWeight: "600",
  },
});
