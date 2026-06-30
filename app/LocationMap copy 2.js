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

const Polyline = dynamic(
  () => import("react-leaflet").then((mod) => mod.Polyline),
  { ssr: false }
);

const DEFAULT_HOTEL_LOCATION = {
  lat: 3.194894,
  lng: 101.5876497,
};

const DEFAULT_RADIUS = 500;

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
  const [hotelLocation, setHotelLocation] = useState(DEFAULT_HOTEL_LOCATION);
  const [userLocation, setUserLocation] = useState(null);
  const [allowedRadius, setAllowedRadius] = useState(DEFAULT_RADIUS);
  const [distance, setDistance] = useState(null);
  const [isInsideHotel, setIsInsideHotel] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [attendanceStatus, setAttendanceStatus] = useState("");

  const checkDistance = (hotel, employee, radius = allowedRadius) => {
    const calculatedDistance = getDistanceInMeters(
      hotel.lat,
      hotel.lng,
      employee.lat,
      employee.lng
    );

    setDistance(calculatedDistance);

    if (calculatedDistance <= radius) {
      setIsInsideHotel(true);
      setStatus(`Inside ${radius}m area. Attendance allowed.`);
    } else {
      setIsInsideHotel(false);
      setStatus(`Outside ${radius}m area. Attendance not allowed.`);
    }
  };

  const getUserLocation = () => {
    setError("");
    setStatus("Getting employee location...");
    setAttendanceStatus("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setStatus("");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const employeeLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        setUserLocation(employeeLocation);
        checkDistance(hotelLocation, employeeLocation);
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
        timeout: 20000,
        maximumAge: 0,
      }
    );
  };

  const setHotelToMyCurrentLocation = () => {
    if (!userLocation) {
      setAttendanceStatus("Please click Refresh My Location first.");
      return;
    }

    const newHotelLocation = {
      lat: userLocation.lat,
      lng: userLocation.lng,
    };

    setHotelLocation(newHotelLocation);
    localStorage.setItem("hotelLocation", JSON.stringify(newHotelLocation));

    checkDistance(newHotelLocation, userLocation);

    setAttendanceStatus(
      "Hotel marker changed to your current location. Now you are inside the radius for testing."
    );
  };

  const resetHotelLocation = () => {
    setHotelLocation(DEFAULT_HOTEL_LOCATION);
    localStorage.setItem(
      "hotelLocation",
      JSON.stringify(DEFAULT_HOTEL_LOCATION)
    );

    if (userLocation) {
      checkDistance(DEFAULT_HOTEL_LOCATION, userLocation);
    }

    setAttendanceStatus("Hotel marker reset to Apartment Permai Blok M.");
  };

  const handleRadiusChange = (value) => {
    const radius = Number(value);
    setAllowedRadius(radius);

    if (hotelLocation && userLocation) {
      checkDistance(hotelLocation, userLocation, radius);
    }
  };

  const handleAttendance = (type) => {
    setAttendanceStatus("");

    if (!userLocation) {
      setAttendanceStatus("Please refresh employee location first.");
      return;
    }

    if (!isInsideHotel) {
      setAttendanceStatus("You are outside the allowed area.");
      return;
    }

    const payload = {
      employeeId: "EMP001",
      hotelId: "APARTMENT_PERMAI_BLOK_M",
      type,
      latitude: userLocation.lat,
      longitude: userLocation.lng,
      gpsAccuracy: userLocation.accuracy,
      distanceFromHotel: distance,
      hotelLatitude: hotelLocation.lat,
      hotelLongitude: hotelLocation.lng,
      allowedRadius,
      time: new Date().toISOString(),
    };

    console.log("Attendance Payload:", payload);

    if (type === "sign_in") {
      setAttendanceStatus("Sign In successful.");
    } else {
      setAttendanceStatus("Sign Out successful.");
    }
  };

  useEffect(() => {
    const savedHotel = localStorage.getItem("hotelLocation");

    if (savedHotel) {
      setHotelLocation(JSON.parse(savedHotel));
    }

    getUserLocation();
  }, []);

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [hotelLocation.lat, hotelLocation.lng];

  return (
    <main style={{ padding: 20, fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ fontSize: 26, fontWeight: "bold" }}>
        Apartment Attendance
      </h1>

      <p style={{ marginTop: 10, color: "#555" }}>
        Employee can sign in and sign out only inside the allowed radius.
      </p>

      <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          onClick={getUserLocation}
          style={{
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

        <button
          onClick={setHotelToMyCurrentLocation}
          style={{
            padding: "12px 20px",
            background: "#7c3aed",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 16,
            cursor: "pointer",
          }}
        >
          Test: Set Hotel Marker To My Location
        </button>

        <button
          onClick={resetHotelLocation}
          style={{
            padding: "12px 20px",
            background: "#64748b",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 16,
            cursor: "pointer",
          }}
        >
          Reset Hotel Marker
        </button>
      </div>

      <div style={{ marginTop: 20 }}>
        <label>
          <strong>Allowed Radius: </strong>
          <select
            value={allowedRadius}
            onChange={(e) => handleRadiusChange(e.target.value)}
            style={{
              padding: 8,
              borderRadius: 6,
              border: "1px solid #ccc",
            }}
          >
            <option value={100}>100 meters</option>
            <option value={300}>300 meters</option>
            <option value={500}>500 meters</option>
            <option value={1000}>1000 meters</option>
            <option value={5000}>5000 meters test</option>
          </select>
        </label>
      </div>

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

      <div
        style={{
          marginTop: 20,
          padding: 15,
          background: "#f8fafc",
          border: "1px solid #e5e7eb",
          borderRadius: 10,
        }}
      >
        <p>
          <strong>Hotel/Apartment Marker:</strong> {hotelLocation.lat},{" "}
          {hotelLocation.lng}
        </p>

        {userLocation ? (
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
              <strong>Distance from marker:</strong>{" "}
              {distance ? `${distance.toFixed(2)} meters` : "Checking..."}
            </p>

            <p>
              <strong>Allowed Radius:</strong> {allowedRadius} meters
            </p>

            <p>
              <strong>Current Status:</strong>{" "}
              {isInsideHotel
                ? `Inside ${allowedRadius}m radius`
                : `Outside ${allowedRadius}m radius`}
            </p>
          </>
        ) : (
          <p>
            <strong>Your Location:</strong> Not detected yet
          </p>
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
          height: 500,
          width: "100%",
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid #ddd",
        }}
      >
        <MapContainer
          center={mapCenter}
          zoom={16}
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

          <Marker position={[hotelLocation.lat, hotelLocation.lng]} />

          {userLocation && (
            <Marker position={[userLocation.lat, userLocation.lng]} />
          )}

          {userLocation && (
            <Polyline
              positions={[
                [hotelLocation.lat, hotelLocation.lng],
                [userLocation.lat, userLocation.lng],
              ]}
            />
          )}
        </MapContainer>
      </div>
    </main>
  );
}