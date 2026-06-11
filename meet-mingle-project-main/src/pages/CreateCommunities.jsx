import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Sparkles, X } from "lucide-react";
import { apiJson, handleUnauthorized } from "../lib/api";

export default function CreateCommunity() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    type: "Public",
  });

  const [memberInput, setMemberInput] = useState("");
  const [members, setMembers] = useState([]);
  const [bannerFile, setBannerFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const addMember = (e) => {
    if (e.key === "Enter" && memberInput.trim()) {
      e.preventDefault();
      const raw = memberInput.trim();
      const [name, emailOrPhone, phoneMaybe] = raw.split(",").map((s) => s.trim());
      const email = (emailOrPhone || "").includes("@") ? emailOrPhone : "";
      const phone = email ? phoneMaybe || "" : emailOrPhone || "";
      setMembers([
        ...members,
        { name: email ? name : "", email, phone, label: raw },
      ]);
      setMemberInput("");
    }
  };

  const removeMember = (index) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    setError("");
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        handleUnauthorized();
        return;
      }

      const fd = new FormData();
      fd.append("name", formData.name);
      fd.append("category", formData.category);
      fd.append("description", formData.description);
      fd.append("type", formData.type);
      fd.append(
        "memberContacts",
        JSON.stringify(
          members.map((m) => ({
            name: m.name || "",
            email: m.email || "",
            phone: m.phone || "",
          })),
        ),
      );
      if (bannerFile) fd.append("bannerFile", bannerFile);

      await apiJson("/communities", { method: "POST", body: fd, auth: true });

      navigate("/communities");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-indigo-100 to-pink-100 dark:from-gray-900 dark:to-black">
      
      {/* Removed <Navbar /> from here */}

      <div className="max-w-5xl mx-auto px-4 py-16">
        {/* HEADER */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-white/40 backdrop-blur px-4 py-2 rounded-full text-purple-700 mb-4 shadow">
            <Sparkles size={16}/> Create Something Amazing
          </div>

          <h1 className="text-5xl font-extrabold bg-gradient-to-r from-purple-600 to-pink-500 text-transparent bg-clip-text">
            Build Your Community
          </h1>

          <p className="text-gray-600 mt-3">
            Bring people together. Build impact. 🚀
          </p>
        </div>

        {/* STEP INDICATOR */}
        <div className="flex justify-center gap-6 mb-10">
          {[1,2,3].map((s)=>(
            <div key={s} className="flex flex-col items-center">
              <div className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-white shadow-lg
                ${step>=s ? "bg-gradient-to-r from-purple-600 to-pink-500 scale-110" : "bg-gray-300"}`}>
                {s}
              </div>
              <span className="text-xs mt-2 text-gray-600">
                {s===1 && "Details"}
                {s===2 && "Members"}
                {s===3 && "Review"}
              </span>
            </div>
          ))}
        </div>

        {/* CARD */}
        <div className="bg-white/40 backdrop-blur-xl border border-white/30 shadow-2xl rounded-3xl p-10 transition-all">

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <input
                name="name"
                placeholder="Community Name"
                value={formData.name}
                onChange={handleChange}
                className="w-full p-4 rounded-xl border focus:ring-2 focus:ring-purple-500"
              />

              <input
                name="category"
                placeholder="Category (Tech, Art, Fitness)"
                value={formData.category}
                onChange={handleChange}
                className="w-full p-4 rounded-xl border focus:ring-2 focus:ring-purple-500"
              />

              <textarea
                name="description"
                placeholder="Describe your community..."
                value={formData.description}
                onChange={handleChange}
                className="w-full p-4 rounded-xl border h-32 focus:ring-2 focus:ring-purple-500"
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Community Banner (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                  className="w-full p-4 rounded-xl border bg-white"
                />
              </div>

              <button
                onClick={() => setStep(2)}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl hover:scale-105 transition"
              >
                Next →
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full p-4 rounded-xl border"
              >
                <option>Public</option>
                <option>Private</option>
              </select>

              {/* MEMBER INPUT */}
              <div>
                <input
                  value={memberInput}
                  onChange={(e)=>setMemberInput(e.target.value)}
                  onKeyDown={addMember}
                  placeholder="Add members: name,email,phone OR email OR phone (press Enter)"
                  className="w-full p-4 rounded-xl border"
                />

                {/* CHIPS */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {members.map((m,i)=>(
                    <div key={i} className="flex items-center gap-2 px-3 py-1 bg-purple-200 text-purple-800 rounded-full text-sm">
                      {m.label || m.email || m.phone || "Member"}
                      <X size={14} className="cursor-pointer" onClick={()=>removeMember(i)} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button onClick={()=>setStep(1)} className="px-6 py-2 border rounded-xl">
                  Back
                </button>

                <button
                  onClick={()=>setStep(3)}
                  className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl"
                >
                  Review →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 REVIEW */}
          {step === 3 && (
            <div className="text-center space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow">
                <h2 className="text-3xl font-bold">{formData.name}</h2>
                <p className="text-purple-600">{formData.category}</p>
                <p className="text-gray-600 mt-3">{formData.description}</p>

                <div className="flex justify-center gap-6 mt-5 text-sm text-gray-500">
                  <span>🔓 {formData.type}</span>
                  <span>👥 {members.length} Members</span>
                </div>

                {/* MEMBERS LIST */}
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  {members.map((m,i)=>(
                    <span key={i} className="px-3 py-1 bg-gray-200 rounded-full text-sm">
                      {m.label || m.email || m.phone || "Member"}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <button onClick={()=>setStep(2)} className="px-6 py-2 border rounded-xl">
                  Back
                </button>

                <button
                  onClick={handleCreate}
                  disabled={loading}
                  className="px-6 py-2 bg-green-500 text-white rounded-xl hover:scale-105 transition"
                >
                  {loading ? "Creating..." : "🚀 Create Community"}
                </button>
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}