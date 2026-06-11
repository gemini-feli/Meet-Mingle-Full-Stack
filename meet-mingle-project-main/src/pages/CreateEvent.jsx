import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Navigation,
  Users,
  DollarSign,
  CheckCircle,
} from "lucide-react";
import LocationMap from "../components/LocationMap";
import { apiJson, getApiBaseUrl, handleUnauthorized } from "../lib/api";

export default function CreateEvent() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [geocodeStatus, setGeocodeStatus] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const apiBaseUrl = getApiBaseUrl();

  const [form, setForm] = useState({
    title: "",
    category: "",
    type: "public",
    description: "",
    date: "",
    time: "",
    locationAddress: "",
    locationLatitude: "",
    locationLongitude: "",
    communityId: "",
    capacity: "",
    volunteers: false,
    volunteersNeeded: "",
    ticketType: "free",
    price: "",
  });
  const [imageFile, setImageFile] = useState(null);

  const next = () => setStep(step < 5 ? step + 1 : step);
  const back = () => setStep(step > 1 ? step - 1 : step);

  const geocodeAddress = async (query = form.locationAddress) => {
    const address = query.trim();
    if (!address) return null;
    setGeocodeStatus("Finding this city on the map...");
    try {
      const response = await fetch(`${apiBaseUrl}/geocode?q=${encodeURIComponent(address)}&limit=5`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to find this city.");
      const results = data.results || [];
      setLocationSuggestions(results);
      const first = results[0];
      if (!first) throw new Error("No map result found. Try adding country or state.");
      setForm((prev) => ({
        ...prev,
        locationAddress: prev.locationAddress || first.address,
        locationLatitude: String(first.latitude),
        locationLongitude: String(first.longitude),
      }));
      setGeocodeStatus(`Mapped to ${first.address}`);
      return first;
    } catch (err) {
      setGeocodeStatus("");
      setError(err.message);
      return null;
    }
  };

  const useCurrentLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          locationAddress: prev.locationAddress || "Current location",
          locationLatitude: String(position.coords.latitude),
          locationLongitude: String(position.coords.longitude),
        }));
      },
      () => setError("Unable to fetch your location. Please allow location permissions."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const publish = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        handleUnauthorized();
        return;
      }

      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("category", form.category || "General");
      fd.append("type", form.type);
      fd.append("description", form.description);
      fd.append("date", form.date);
      fd.append("time", form.time);
      fd.append("locationAddress", form.locationAddress);
      if (form.locationLatitude !== "") fd.append("locationLatitude", form.locationLatitude);
      if (form.locationLongitude !== "") fd.append("locationLongitude", form.locationLongitude);
      if (form.communityId) fd.append("community", form.communityId);
      fd.append("capacity", String(Number(form.capacity) || 0));
      fd.append("volunteers", String(Boolean(form.volunteers)));
      fd.append("volunteersNeeded", String(Number(form.volunteersNeeded) || 0));
      fd.append("ticketType", form.ticketType);
      fd.append("price", String(form.ticketType === "paid" ? Number(form.price) || 0 : 0));
      if (imageFile) fd.append("imageFile", imageFile);

      await apiJson("/events", { method: "POST", body: fd, auth: true });

      alert("🎉 Event Published!");
      navigate(form.category === "Volunteer" || form.volunteers ? "/volunteer" : "/events");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-100">
      
      {/* Notice Navbar is gone from here! It's handled by App.jsx now. */}

      <div className="max-w-6xl mx-auto px-6 py-10">
        
        {/* HEADER */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-gray-800">
            Create Event 🚀
          </h1>
          <p className="text-gray-500">
            Design your event and connect your community
          </p>
        </div>

        {/* STEPS */}
        <div className="flex justify-between mb-10">
          {["Basic", "Details", "Location", "Tickets", "Review"].map((s, i) => (
            <div key={i} className="flex-1 text-center">
              <div
                className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${
                  step >= i + 1
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-200"
                }`}
              >
                {step > i + 1 ? <CheckCircle size={18} /> : i + 1}
              </div>
              <p className="text-sm mt-2 font-medium text-gray-700">{s}</p>
            </div>
          ))}
        </div>

        {/* FORM CARD */}
        <div className="bg-white shadow-xl rounded-3xl p-8 space-y-6">

          {/* STEP 1 */}
          {step === 1 && (
            <>
              <input
                placeholder="Event Title"
                value={form.title}
                className="w-full border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
              />

              <select
                value={form.category}
                className="w-full border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value, volunteers: e.target.value === "Volunteer" ? true : form.volunteers })
                }
              >
                <option value="">Select Category</option>
                <option value="Workshop">Workshop</option>
                <option value="Conference">Conference</option>
                <option value="Social">Social</option>
                <option value="Volunteer">Volunteer</option>
              </select>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Image (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full border p-3 rounded-xl bg-white"
                />
                <p className="text-xs text-gray-500 mt-2">If you don’t upload, an image will be chosen automatically by category.</p>
              </div>

              <select
                value={form.type}
                className="w-full border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value })
                }
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>

              <textarea
                placeholder="Description"
                value={form.description}
                className="w-full border p-3 rounded-xl h-32"
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="grid md:grid-cols-2 gap-4">
              <input
                type="date"
                value={form.date}
                className="border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
              />

              <input
                type="time"
                value={form.time}
                className="border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, time: e.target.value })
                }
              />

              <input
                placeholder="Capacity"
                type="number"
                value={form.capacity}
                className="border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, capacity: e.target.value })
                }
              />

              <div className="flex items-center gap-2 p-3">
                <input
                  type="checkbox"
                  checked={form.volunteers}
                  className="w-4 h-4 text-indigo-600 rounded"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      volunteers: e.target.checked,
                    })
                  }
                />
                <label className="text-gray-700 font-medium">Need Volunteers</label>
              </div>

              {form.volunteers && (
                <input
                  placeholder="Volunteers Needed"
                  type="number"
                  value={form.volunteersNeeded}
                  className="border p-3 rounded-xl col-span-1 md:col-span-2"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      volunteersNeeded: e.target.value,
                    })
                  }
                />
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <>
              <input
                placeholder="Address"
                value={form.locationAddress}
                className="w-full border p-3 rounded-xl"
                list="location-suggestions"
                onBlur={() => {
                  if (form.locationAddress && (!form.locationLatitude || !form.locationLongitude)) {
                    geocodeAddress();
                  }
                }}
                onChange={(e) =>
                  setForm({ ...form, locationAddress: e.target.value, locationLatitude: "", locationLongitude: "" })
                }
              />
              <datalist id="location-suggestions">
                {locationSuggestions.map((item) => (
                  <option key={`${item.latitude}-${item.longitude}`} value={item.address} />
                ))}
              </datalist>
              <button
                type="button"
                onClick={() => geocodeAddress()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-brand-purple rounded-xl font-medium hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-200"
              >
                <MapPin size={16} />
                Find City On Map
              </button>
              <button
                type="button"
                onClick={useCurrentLocation}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-brand-purple rounded-xl font-medium hover:bg-purple-200 dark:bg-purple-900/30 dark:text-purple-200"
              >
                <Navigation size={16} />
                Use Current Location
              </button>
              {geocodeStatus && <p className="text-sm text-green-600 dark:text-green-400">{geocodeStatus}</p>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  placeholder="Latitude (optional)"
                  value={form.locationLatitude}
                  className="w-full border p-3 rounded-xl"
                  onChange={(e) => setForm({ ...form, locationLatitude: e.target.value })}
                />
                <input
                  placeholder="Longitude (optional)"
                  value={form.locationLongitude}
                  className="w-full border p-3 rounded-xl"
                  onChange={(e) => setForm({ ...form, locationLongitude: e.target.value })}
                />
              </div>

              <LocationMap
                latitude={form.locationLatitude === "" ? null : Number(form.locationLatitude)}
                longitude={form.locationLongitude === "" ? null : Number(form.locationLongitude)}
                address={form.locationAddress}
                height={200}
              />
            </>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <>
              <select
                value={form.ticketType}
                className="w-full border p-3 rounded-xl"
                onChange={(e) =>
                  setForm({ ...form, ticketType: e.target.value })
                }
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>

              {form.ticketType === "paid" && (
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    placeholder="Price"
                    type="number"
                    value={form.price}
                    className="w-full border p-3 pl-10 rounded-xl"
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                  />
                </div>
              )}
            </>
          )}

          {/* STEP 5 (REVIEW) */}
          {step === 5 && (
            <div className="space-y-4 bg-gray-50 p-6 rounded-xl border border-gray-100">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">{form.title || "Untitled Event"}</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
                <p className="flex items-center gap-2">
                  <Calendar className="text-indigo-500" size={18} /> 
                  <b>Date:</b> {form.date || "TBD"} at {form.time || "TBD"}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="text-indigo-500" size={18} /> 
                  <b>Location:</b> {form.locationAddress || "TBD"}
                </p>
                <p className="flex items-center gap-2">
                  <Users className="text-indigo-500" size={18} /> 
                  <b>Capacity:</b> {form.capacity || "Unlimited"}
                </p>
                <p className="flex items-center gap-2">
                  <DollarSign className="text-indigo-500" size={18} /> 
                  <b>Tickets:</b> {form.ticketType === "free" ? "Free" : `$${form.price}`}
                </p>
              </div>

              {form.volunteers && (
                 <p className="inline-block mt-4 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                   🤝 Looking for {form.volunteersNeeded} volunteers
                 </p>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          {/* BUTTONS */}
          <div className="flex justify-between pt-6">
            <button
              onClick={back}
              disabled={step === 1}
              className={`px-5 py-2 rounded-xl font-medium transition-colors ${
                step === 1 
                ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              Back
            </button>

            {step === 5 ? (
              <button
                onClick={publish}
                disabled={isSubmitting}
                className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200"
              >
                {isSubmitting ? "Publishing..." : "Publish 🚀"}
              </button>
            ) : (
              <button
                onClick={next}
                className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
