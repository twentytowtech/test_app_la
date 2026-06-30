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

export default function Home() {
  const [userLocation, setUserLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  // Example hotel location: Kuala Lumpur
  // Change this to your hotel latitude and longitude
  const hotelLocation = {
    lat: 3.139,
    lng: 101.6869,
  };

  const allowedRadius = 100; // meters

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

        const userPos = {
          lat: employeeLat,
          lng: employeeLng,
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
          setStatus("Inside hotel area. Check-in allowed.");
        } else {
          setStatus("Outside hotel area. Check-in not allowed.");
        }
      },
      (err) => {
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
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    getLocation();
  }, []);

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [hotelLocation.lat, hotelLocation.lng];

  return (
    <main style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ fontSize: "26px", fontWeight: "bold" }}>
        Hotel Attendance Location
      </h1>

      <p style={{ marginTop: "10px", color: "#555" }}>
        This page checks employee mobile location and compares it with the hotel
        area.
      </p>

      <button
        onClick={getLocation}
        style={{
          marginTop: "20px",
          padding: "12px 20px",
          background: "#2563eb",
          color: "#fff",
          border: "none",
          borderRadius: "8px",
          fontSize: "16px",
          cursor: "pointer",
        }}
      >
        Check My Location
      </button>

      {status && (
        <div
          style={{
            marginTop: "20px",
            padding: "15px",
            borderRadius: "8px",
            background: status.includes("allowed") ? "#dcfce7" : "#fee2e2",
            color: status.includes("allowed") ? "#166534" : "#991b1b",
            fontWeight: "bold",
          }}
        >
          {status}
        </div>
      )}

      {error && (
        <div
          style={{
            marginTop: "20px",
            padding: "15px",
            borderRadius: "8px",
            background: "#fee2e2",
            color: "#991b1b",
            fontWeight: "bold",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ marginTop: "20px" }}>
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
              <strong>Distance from hotel:</strong>{" "}
              {distance ? distance.toFixed(2) : 0} meters
            </p>

            <p>
              <strong>Allowed Radius:</strong> {allowedRadius} meters
            </p>
          </>
        )}
      </div>

      <div
        style={{
          marginTop: "20px",
          height: "450px",
          width: "100%",
          borderRadius: "12px",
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
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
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