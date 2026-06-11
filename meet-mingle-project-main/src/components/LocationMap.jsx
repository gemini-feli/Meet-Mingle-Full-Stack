import React from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

function googleMapsDirectionsUrl(point) {
  const destination = `${point.latitude},${point.longitude}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

function openDirections(point) {
  window.open(googleMapsDirectionsUrl(point), "_blank", "noopener,noreferrer");
}

export default function LocationMap({ latitude, longitude, address, height = 240, events = [] }) {
  const explicitPoint =
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    typeof longitude === "number" &&
    Number.isFinite(longitude)
      ? { latitude, longitude, address: address || "Location", title: address || "Location" }
      : null;
  const points = [
    ...(explicitPoint ? [explicitPoint] : []),
    ...events
      .map((event) => ({
        ...event,
        latitude: event.location?.latitude,
        longitude: event.location?.longitude,
        address: event.location?.address || "",
      }))
      .filter(
        (event) =>
          typeof event.latitude === "number" &&
          Number.isFinite(event.latitude) &&
          typeof event.longitude === "number" &&
          Number.isFinite(event.longitude),
      ),
  ];

  if (!points.length) {
    return (
      <div
        className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-sm text-gray-500 dark:text-gray-300"
        style={{ height }}
      >
        Map unavailable. Add coordinates to show event locations.
      </div>
    );
  }

  const center = [points[0].latitude, points[0].longitude];
  const zoom = points.length > 1 ? 11 : 13;

  return (
    <div className="w-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
      <MapContainer center={center} zoom={zoom} style={{ height, width: "100%" }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((point) => {
          const directionsUrl = googleMapsDirectionsUrl(point);
          return (
          <CircleMarker
            key={point._id || `${point.latitude}-${point.longitude}`}
            center={[point.latitude, point.longitude]}
            radius={10}
            pathOptions={{ color: "#7c3aed", fillColor: "#9b2cdd", fillOpacity: 0.85 }}
            eventHandlers={{
              click: () => openDirections(point),
            }}
          >
            <Popup>
              <strong>{point.title || "Event"}</strong>
              <br />
              {point.address || "Location"}
              <br />
              <a href={directionsUrl} target="_blank" rel="noreferrer">
                Open route in Google Maps
              </a>
            </Popup>
          </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
