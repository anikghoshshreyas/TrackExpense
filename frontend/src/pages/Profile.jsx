import React, { useState, useEffect } from "react";
import { profileStyles } from "../assets/dummyStyles";
import axios from "axios";
import { User, Lock, Eye, EyeOff, Check, AlertCircle } from "lucide-react";

const API = "https://trackexpense-rhuq.onrender.com/api";
const getToken = () => localStorage.getItem("token") || sessionStorage.getItem("token");
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

const Profile = ({ user: propUser, setUser }) => {
  const [profile, setProfile] = useState(propUser || { name: "", email: "" });
  const [profileForm, setProfileForm] = useState({ name: profile.name || "", email: profile.email || "" });
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwModal, setPwModal] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API}/user/me`, { headers: authHeaders() });
        const u = res.data?.user || res.data;
        setProfile(u);
        setProfileForm({ name: u.name || "", email: u.email || "" });
      } catch (err) {
        console.error("Failed to load profile", err);
      }
    };
    fetchProfile();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await axios.put(`${API}/user/profile`, profileForm, { headers: authHeaders() });
      const updated = res.data?.user || profileForm;
      setProfile(updated);
      if (setUser) setUser(updated);
      // Update storage
      const stored = localStorage.getItem("user") ? localStorage : sessionStorage;
      stored.setItem("user", JSON.stringify(updated));
      setProfileEditing(false);
      setProfileMsg({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setProfileMsg({ type: "error", text: err?.response?.data?.message || "Update failed." });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: "error", text: "New passwords do not match." });
      return;
    }
    if (pwForm.newPassword.length < 8) {
      setPwMsg({ type: "error", text: "Password must be at least 8 characters." });
      return;
    }
    setPwSaving(true);
    try {
      await axios.put(`${API}/user/password`, {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      }, { headers: authHeaders() });
      setPwMsg({ type: "success", text: "Password changed successfully." });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => { setPwModal(false); setPwMsg(null); }, 1500);
    } catch (err) {
      setPwMsg({ type: "error", text: err?.response?.data?.message || "Password change failed." });
    } finally {
      setPwSaving(false);
    }
  };

  const initial = profile?.name?.[0]?.toUpperCase() || "U";

  return (
    <div className={profileStyles.container}>
      <div className={profileStyles.mainContainer}>
        {/* Header */}
        <div className={profileStyles.header}>
          <div className={profileStyles.avatar}>
            <span className="text-4xl font-bold text-white">{initial}</span>
          </div>
          <h1 className={profileStyles.userName}>{profile.name || "User"}</h1>
          <p className={profileStyles.userEmail}>{profile.email || ""}</p>
        </div>

        {/* Content */}
        <div className={profileStyles.content}>
          {profileMsg && (
            <div className={`flex items-center gap-2 p-3 rounded-xl mb-6 text-sm ${profileMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {profileMsg.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {profileMsg.text}
            </div>
          )}

          <div className={profileStyles.grid}>
            {/* Profile Info Card */}
            <div className={profileStyles.card}>
              <h2 className={profileStyles.cardTitle}>
                <User className={profileStyles.icon} /> Personal Info
                {!profileEditing && (
                  <button onClick={() => setProfileEditing(true)} className={`ml-auto ${profileStyles.editButton}`}>Edit</button>
                )}
              </h2>

              {profileEditing ? (
                <form onSubmit={handleProfileSave} className="space-y-4">
                  <div>
                    <label className={profileStyles.label}>Full Name</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                      className={profileStyles.input}
                    />
                  </div>
                  <div>
                    <label className={profileStyles.label}>Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))}
                      className={profileStyles.input}
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={profileSaving} className={profileStyles.buttonPrimary}>
                      {profileSaving ? "Saving..." : "Save Changes"}
                    </button>
                    <button type="button" onClick={() => { setProfileEditing(false); setProfileForm({ name: profile.name, email: profile.email }); }} className={profileStyles.buttonSecondary}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className={profileStyles.label}>Full Name</label>
                    <p className="text-gray-800 font-medium">{profile.name || "—"}</p>
                  </div>
                  <div>
                    <label className={profileStyles.label}>Email Address</label>
                    <p className="text-gray-800 font-medium">{profile.email || "—"}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Security Card */}
            <div className={profileStyles.card}>
              <h2 className={profileStyles.cardTitle}>
                <Lock className={profileStyles.icon} /> Security
              </h2>
              <div className={profileStyles.securityItem}>
                <div>
                  <p className="font-medium text-gray-700">Password</p>
                  <p className={profileStyles.securityText}>••••••••</p>
                </div>
                <button onClick={() => setPwModal(true)} className={profileStyles.changeButton}>
                  Change
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Modal */}
      {pwModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={profileStyles.modalContent}>
            <div className={profileStyles.modalHeader}>
              <h3 className={profileStyles.modalTitle}>Change Password</h3>
              <button onClick={() => { setPwModal(false); setPwMsg(null); }} className="text-gray-400 hover:text-gray-700 text-xl">&times;</button>
            </div>

            {pwMsg && (
              <div className={`flex items-center gap-2 p-3 rounded-xl mb-4 text-sm ${pwMsg.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {pwMsg.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {pwMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className={profileStyles.passwordLabel}>Current Password</label>
                <div className={profileStyles.passwordContainer}>
                  <input
                    type={showCur ? "text" : "password"}
                    value={pwForm.currentPassword}
                    onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                    className={profileStyles.input}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowCur(v => !v)} className={profileStyles.passwordToggle}>
                    {showCur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className={profileStyles.passwordLabel}>New Password</label>
                <div className={profileStyles.passwordContainer}>
                  <input
                    type={showNew ? "text" : "password"}
                    value={pwForm.newPassword}
                    onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                    className={profileStyles.input}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowNew(v => !v)} className={profileStyles.passwordToggle}>
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className={profileStyles.passwordLabel}>Confirm New Password</label>
                <input
                  type="password"
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  className={profileStyles.input}
                  placeholder="••••••••"
                />
              </div>
              <button type="submit" disabled={pwSaving}
                className="w-full bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white py-2.5 rounded-xl font-medium transition-all shadow-md mt-2">
                {pwSaving ? "Saving..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
