
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../src/lib/firebase";

export default function ServiceScreen() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [serviceType, setServiceType] = useState("Installation");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const submitBooking = async () => {
    if (!name.trim() || !phone.trim() || !address.trim() ||
        !city.trim() || !pincode.trim()) {
      Alert.alert("Missing Details", "Please fill all required fields.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert("Invalid Phone", "Enter a valid 10-digit mobile number.");
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      Alert.alert("Invalid PIN", "Enter a valid 6-digit PIN code.");
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      Alert.alert("Login Required", "Please sign in before booking a service.");
      return;
    }

    setLoading(true);

    try {
      const booking = await addDoc(collection(db, "services"), {
        userId: user.uid,
        customerName: name.trim(),
        phone,
        address: address.trim(),
        city: city.trim(),
        pincode,
        serviceType,
        description: description.trim(),
        status: "requested",
        createdAt: serverTimestamp(),
      });

      Alert.alert(
        "Booking Successful",
        `Your service request ID is ${booking.id}`
      );

      setName("");
      setPhone("");
      setAddress("");
      setCity("");
      setPincode("");
      setDescription("");
      setServiceType("Installation");
    } catch (error: any) {
      console.error(error);
      Alert.alert("Booking Failed", error.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Book a Service</Text>
      <Text style={styles.subtitle}>
        Schedule installation, maintenance or repair for your purifier.
      </Text>

      <Text style={styles.label}>Full Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Mobile Number *</Text>
      <TextInput
        style={styles.input}
        placeholder="10-digit mobile number"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        maxLength={10}
      />

      <Text style={styles.label}>Service Type *</Text>
      <View style={styles.options}>
        {["Installation", "Maintenance", "Repair"].map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setServiceType(type)}
            style={[
              styles.option,
              serviceType === type && styles.selectedOption,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                serviceType === type && styles.selectedText,
              ]}
            >
              {type}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Address *</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Enter complete address"
        value={address}
        onChangeText={setAddress}
        multiline
      />

      <Text style={styles.label}>City *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter city"
        value={city}
        onChangeText={setCity}
      />

      <Text style={styles.label}>PIN Code *</Text>
      <TextInput
        style={styles.input}
        placeholder="6-digit PIN code"
        keyboardType="number-pad"
        value={pincode}
        onChangeText={setPincode}
        maxLength={6}
      />

      <Text style={styles.label}>Additional Details</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Describe your issue (optional)"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <TouchableOpacity
        style={styles.submitButton}
        onPress={submitBooking}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitText}>Submit Service Request</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FA",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#12343B",
  },
  subtitle: {
    color: "#64748B",
    marginTop: 6,
    marginBottom: 22,
  },
  label: {
    fontWeight: "600",
    marginBottom: 7,
    marginTop: 15,
    color: "#334155",
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
  },
  multiline: {
    minHeight: 85,
    textAlignVertical: "top",
  },
  options: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  option: {
    borderWidth: 1,
    borderColor: "#087E8B",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 9,
  },
  selectedOption: {
    backgroundColor: "#087E8B",
  },
  optionText: {
    color: "#087E8B",
    fontWeight: "600",
  },
  selectedText: {
    color: "#FFFFFF",
  },
  submitButton: {
    backgroundColor: "#087E8B",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 25,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
