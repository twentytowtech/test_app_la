"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";

const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);

const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);

const Circle = dynamic(
  () => import("react-leaflet").then((mod) => mod.Circle),
  { ssr: false }
);

function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (value) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function LocationMap() {
  const [userLocation, setUserLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  const [isInsideHotel, setIsInsideHotel] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState("");

  // Change this to your real hotel location
  const hotelLocation = {
    lat: 3.139,
    lng: 101.6869,
  };

  // 100 meter hotel radius
  const allowedRadius = 100;

  const getLocation = () => {
    setError("");
    setStatus("Getting location...");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setStatus("");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const employeeLat = position.coords.latitude;
        const employeeLng = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        const userPos = {
          lat: employeeLat,
          lng: employeeLng,
          accuracy,
        };

        setUserLocation(userPos);

        const calculatedDistance = getDistanceInMeters(
          hotelLocation.lat,
          hotelLocation.lng,
          employeeLat,
          employeeLng
        );

        setDistance(calculatedDistance);

        if (calculatedDistance <= allowedRadius) {
          setIsInsideHotel(true);
          setStatus("Inside hotel area. Attendance allowed.");
        } else {
          setIsInsideHotel(false);
          setStatus("Outside hotel area. Attendance not allowed.");
        }
      },
      (err) => {
        setIsInsideHotel(false);

        if (err.code === 1) {
          setError("Location permission denied. Please allow location access.");
        } else if (err.code === 2) {
          setError("Location unavailable. Please turn on GPS.");
        } else if (err.code === 3) {
          setError("Location request timeout. Try again.");
        } else {
          setError("Unable to get location.");
        }

        setStatus("");
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const handleAttendance = async (type) => {
    if (!isInsideHotel || !userLocation) {
      setAttendanceStatus("You are outside the hotel area.");
      return;
    }

    const payload = {
      employeeId: "EMP001", // replace with logged-in user id
      type, // sign_in or sign_out
      latitude: userLocation.lat,
      longitude: userLocation.lng,
      distanceFromHotel: distance,
      hotelLatitude: hotelLocation.lat,
      hotelLongitude: hotelLocation.lng,
      allowedRadius,
      time: new Date().toISOString(),
    };

    console.log("Attendance Payload:", payload);

    // Later send this to your backend API
    // await fetch("/api/attendance", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //   },
    //   body: JSON.stringify(payload),
    // });

    if (type === "sign_in") {
      setAttendanceStatus("Sign In successful.");
    } else {
      setAttendanceStatus("Sign Out successful.");
    }
  };

  useEffect(() => {
    getLocation();
  }, []);

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [hotelLocation.lat, hotelLocation.lng];

  return (
    <main style={{ padding: 20, fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ fontSize: 26, fontWeight: "bold" }}>
        Hotel Employee Attendance
      </h1>

      <p style={{ marginTop: 10, color: "#555" }}>
        Employee can sign in and sign out only inside the hotel 100 meter area.
      </p>

      <button
        onClick={getLocation}
        style={{
          marginTop: 20,
          padding: "12px 20px",
          background: "#2563eb",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        Refresh My Location
      </button>

      {status && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            borderRadius: 8,
            background: isInsideHotel ? "#dcfce7" : "#fee2e2",
            color: isInsideHotel ? "#166534" : "#991b1b",
            fontWeight: "bold",
          }}
        >
          {status}
        </div>
      )}

      {error && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            borderRadius: 8,
            background: "#fee2e2",
            color: "#991b1b",
            fontWeight: "bold",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <p>
          <strong>Hotel Location:</strong> {hotelLocation.lat},{" "}
          {hotelLocation.lng}
        </p>

        {userLocation && (
          <>
            <p>
              <strong>Your Location:</strong> {userLocation.lat},{" "}
              {userLocation.lng}
            </p>

            <p>
              <strong>GPS Accuracy:</strong>{" "}
              {userLocation.accuracy
                ? `${userLocation.accuracy.toFixed(2)} meters`
                : "Unknown"}
            </p>

            <p>
              <strong>Distance from hotel:</strong>{" "}
              {distance ? distance.toFixed(2) : 0} meters
            </p>

            <p>
              <strong>Allowed Radius:</strong> {allowedRadius} meters
            </p>
          </>
        )}
      </div>

      <div style={{ marginTop: 25, display: "flex", gap: 12 }}>
        <button
          onClick={() => handleAttendance("sign_in")}
          disabled={!isInsideHotel}
          style={{
            padding: "12px 22px",
            background: isInsideHotel ? "#16a34a" : "#9ca3af",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 16,
            cursor: isInsideHotel ? "pointer" : "not-allowed",
          }}
        >
          Sign In
        </button>

        <button
          onClick={() => handleAttendance("sign_out")}
          disabled={!isInsideHotel}
          style={{
            padding: "12px 22px",
            background: isInsideHotel ? "#dc2626" : "#9ca3af",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 16,
            cursor: isInsideHotel ? "pointer" : "not-allowed",
          }}
        >
          Sign Out
        </button>
      </div>

      {attendanceStatus && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            borderRadius: 8,
            background: "#e0f2fe",
            color: "#075985",
            fontWeight: "bold",
          }}
        >
          {attendanceStatus}
        </div>
      )}

      <div
        style={{
          marginTop: 20,
          height: 450,
          width: "100%",
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid #ddd",
        }}
      >
        <MapContainer
          center={mapCenter}
          zoom={17}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Circle
            center={[hotelLocation.lat, hotelLocation.lng]}
            radius={allowedRadius}
          />

          {userLocation && (
            <Marker position={[userLocation.lat, userLocation.lng]} />
          )}
        </MapContainer>
      </div>
    </main>
  );
}