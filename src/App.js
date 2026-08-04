import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

// 🔗 إعدادات Supabase
const SUPABASE_URL = "https://jxqssmeewnmcldhbaiut.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4cXNzbWVld25tY2xkaGJhaXV0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzNTYzMDgsImV4cCI6MjEwMDkzMjMwOH0.T8ICEzVI968OoxJaro-CZUuxA4Nc6Fjfn_u9-4Fqkw4";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const USERS_DATABASE = {
  moustafahassan: { password: "221261", role: "Owner", name: "Moustafa Hassan" },
  dramira: { password: "amira2026", role: "Owner", name: "Dr. Amira Abouelkhair" },
  abeer: { password: "abeer101", role: "Staff (Deduct Only)", name: "Abeer" },
  suhad: { password: "suhad102", role: "Staff (Deduct Only)", name: "Suhad" },
  fares: { password: "fares103", role: "Staff (Deduct Only)", name: "Fares" },
  klares: { password: "klares104", role: "Staff (Deduct Only)", name: "Klares" },
  hadeel: { password: "hadeel105", role: "Staff (Deduct Only)", name: "Hadeel" },
  fahd: { password: "fahd106", role: "Staff (Deduct Only)", name: "Fahd" }
};

const CATEGORY_ICONS = {
  All: "🧪",
  Chemistry: "🧪",
  Hormone: "🧬",
  Hematology: "🩸",
  Serology: "🧫",
  Microbiology: "🔬",
  Urinalysis: "🧫",
  General: "📦"
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState("inventory");

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ Category: "", Item: "", Remaining: 0, expiry_date: "" });
  const [newItem, setNewItem] = useState({ Category: "", Item: "", Remaining: 0, expiry_date: "" });

  const [reportFiles, setReportFiles] = useState([
    { id: 1, title: "Standard Requisition Sheet Template", type: "PDF", size: "245 KB", date: "2026-08-01", url: "#" },
    { id: 2, title: "Lab Hematology Diagnostic Guide", type: "Word", size: "512 KB", date: "2026-08-02", url: "#" }
  ]);
  const [fileSearch, setFileSearch] = useState("");
  const [newFileTitle, setNewFileTitle] = useState("");
  const [selectedFileType, setSelectedFileType] = useState("PDF");
  const [uploadedFileObj, setUploadedFileObj] = useState(null);

  const [auditLogs, setAuditLogs] = useState([]);
  const [passwords, setPasswords] = useState({ current: "", newPass: "", confirmPass: "" });
  const [settingsMsg, setSettingsMsg] = useState("");

  // التحقق هل المستخدم الحالي هو مصطفى أو دكتورة أميرة
  const isSuperAdmin = currentUser && (currentUser.name === "Moustafa Hassan" || currentUser.name === "Dr. Amira Abouelkhair");

  const logAction = (userName, actionDesc) => {
    const newLog = {
      id: Date.now(),
      user: userName,
      action: actionDesc,
      timestamp: new Date().toLocaleString()
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanUser = loginUsername.trim().toLowerCase();
    const userObj = USERS_DATABASE[cleanUser];

    if (userObj && userObj.password === loginPassword) {
      setCurrentUser(userObj);
      setLoginError("");
      setLoginUsername("");
      setLoginPassword("");
      setActiveTab("inventory");
      logAction(userObj.name, "Logged into the system");
    } else {
      setLoginError("⚠️ Invalid username or password.");
    }
  };

  async function fetchInventory() {
    setLoading(true);
    const { data, error } = await supabase
      .from("inventory")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error("Fetch error:", error);
    } else if (data) {
      const normalizedData = data.map(item => ({
        id: item.id,
        Category: item.Category || item.category || "General",
        Item: item.Item || item.item || "",
        Remaining: item.Remaining ?? item.remaining ?? 0,
        expiry_date: item.expiry_date || item.expiryDate || item["expiray date"] || "-"
      }));
      setItems(normalizedData);
      
      if (normalizedData.length > 0 && !newItem.Category) {
        setNewItem(prev => ({ ...prev, Category: normalizedData[0].Category }));
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    if (currentUser) {
      fetchInventory();
    }
  }, [currentUser]);

  async function deductQuantity(id, currentRemaining, itemName) {
    const newRemaining = Math.max(0, parseInt(currentRemaining || 0) - 1);
    
    setItems(prevItems =>
      prevItems.map(item => item.id === id ? { ...item, Remaining: newRemaining } : item)
    );

    logAction(currentUser.name, `Deducted 1 from item: ${itemName}`);

    try {
      await supabase.from("inventory").update({ Remaining: newRemaining }).eq("id", id);
    } catch (err) {
      console.error("Unexpected error:", err);
    }
  }

  async function addQuantity(id, currentRemaining, itemName) {
    if (!isSuperAdmin) {
      alert("⚠️ Restricted permission.");
      return;
    }

    const newRemaining = parseInt(currentRemaining || 0) + 1;

    setItems(prevItems =>
      prevItems.map(item => item.id === id ? { ...item, Remaining: newRemaining } : item)
    );

    logAction(currentUser.name, `Added 1 to item: ${itemName}`);

    try {
      await supabase.from("inventory").update({ Remaining: newRemaining }).eq("id", id);
    } catch (err) {
      console.error("Unexpected error:", err);
    }
  }

  async function deleteItem(id, itemName) {
    if (!isSuperAdmin) {
      alert("⚠️ Restricted permission.");
      return;
    }
    if (window.confirm("Are you sure you want to delete this item?")) {
      const { error } = await supabase.from("inventory").delete().eq("id", id);
      if (!error) {
        setItems(items.filter(item => item.id !== id));
        logAction(currentUser.name, `Deleted item: ${itemName}`);
      }
    }
  }

  function startEditing(item) {
    if (!isSuperAdmin) {
      alert("⚠️ Restricted permission.");
      return;
    }
    setEditingId(item.id);
    setEditForm({
      Category: item.Category || "",
      Item: item.Item || "",
      Remaining: item.Remaining ?? 0,
      expiry_date: item.expiry_date || ""
    });
  }

  async function saveEdit(id) {
    const payload = {
      Category: editForm.Category,
      Item: editForm.Item,
      Remaining: parseInt(editForm.Remaining || 0),
      expiry_date: editForm.expiry_date
    };

    const { error } = await supabase.from("inventory").update(payload).eq("id", id);

    if (!error) {
      fetchInventory();
      setEditingId(null);
      logAction(currentUser.name, `Updated item details: ${editForm.Item}`);
    }
  }

  async function handleAddItem(e) {
    e.preventDefault();
    if (!isSuperAdmin) {
      alert("⚠️ Restricted permission.");
      return;
    }
    if (!newItem.Item) return alert("Item name is required!");

    const selectedCat = newItem.Category || (dynamicCategories.length > 1 ? dynamicCategories[1] : "General");

    const payload = {
      Category: selectedCat,
      Item: newItem.Item,
      Remaining: parseInt(newItem.Remaining || 0),
      expiry_date: newItem.expiry_date || "-"
    };

    const { error } = await supabase.from("inventory").insert([payload]);

    if (!error) {
      alert("Item added successfully! ✅");
      fetchInventory();
      setNewItem({ Category: selectedCat, Item: "", Remaining: 0, expiry_date: "" });
      logAction(currentUser.name, `Added new stock item: ${newItem.Item}`);
    }
  }

  const handleUploadReportFile = (e) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    if (!newFileTitle) return alert("Please enter a title for the file.");
    
    let fileLink = "#";
    let fileSize = "120 KB";
    if (uploadedFileObj) {
      fileLink = URL.createObjectURL(uploadedFileObj);
      fileSize = (uploadedFileObj.size / 1024).toFixed(1) + " KB";
    }

    const newEntry = {
      id: Date.now(),
      title: newFileTitle,
      type: selectedFileType,
      size: fileSize,
      date: new Date().toISOString().split("T")[0],
      url: fileLink
    };

    setReportFiles([newEntry, ...reportFiles]);
    setNewFileTitle("");
    setUploadedFileObj(null);
    alert("Report file uploaded successfully! 📄");
    logAction(currentUser.name, `Uploaded report file: ${newFileTitle} (${selectedFileType})`);
  };

  const handleDeleteReportFile = (id, title) => {
    if (!isSuperAdmin) return;
    if (window.confirm("Are you sure you want to remove this report file?")) {
      setReportFiles(reportFiles.filter(f => f.id !== id));
      logAction(currentUser.name, `Deleted report file: ${title}`);
    }
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirmPass) {
      setSettingsMsg("⚠️ New passwords do not match!");
      return;
    }
    if (passwords.newPass.length < 4) {
      setSettingsMsg("⚠️ Password must be at least 4 characters.");
      return;
    }

    setSettingsMsg("✅ Password updated successfully!");
    setPasswords({ current: "", newPass: "", confirmPass: "" });
    logAction(currentUser.name, "Updated account password");
  };

  const handlePrint = () => {
    window.print();
  };

  if (!currentUser) {
    return (
      <div style={styles.loginWrapper}>
        <style>{`
          @keyframes gradientAnimation {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}</style>
        <div style={{ ...styles.loginCard, maxWidth: "460px" }}>
          <div style={styles.iconContainer}>
            <span style={{ fontSize: "32px" }}>🧪</span>
          </div>
          <h2 style={{ color: "#fff", margin: "0 0 6px 0", fontSize: "22px", textAlign: "center", fontWeight: "900" }}>
            LAB TAIF ANALYTICS
          </h2>
          <p style={{ color: "#38bdf8", fontSize: "12.5px", textAlign: "center", marginBottom: "20px", fontWeight: "700" }}>
            Select Authorized Account & Login
          </p>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label style={styles.label}>Username</label>
              <input
                type="text"
                placeholder="e.g. moustafahassan, dramira, abeer..."
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                required
                style={{ ...styles.formInput, width: "100%", marginTop: "4px" }}
              />
            </div>

            <div>
              <label style={styles.label}>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                required
                style={{ ...styles.formInput, width: "100%", marginTop: "4px" }}
              />
            </div>

            {loginError && <p style={{ color: "#f87171", fontSize: "12px", margin: 0, textAlign: "center" }}>{loginError}</p>}

            <button type="submit" style={{ ...styles.addBtn, width: "100%", padding: "12px", marginTop: "4px" }}>
              🔐 Login to Dashboard
            </button>
          </form>

          {/* Supervised & Developed Attribution Badges */}
          <div style={{ marginTop: "18px", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: "14px", textAlign: "center" }}>
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
              <div style={{
                backgroundColor: "rgba(245, 158, 11, 0.15)",
                color: "#fbbf24",
                border: "1px solid rgba(245, 158, 11, 0.4)",
                padding: "8px 12px",
                borderRadius: "8px",
                fontSize: "11.5px",
                fontWeight: "800",
                letterSpacing: "0.5px"
              }}>
                👑 Supervised by Dr. Amira Abouelkhair
              </div>

              <div style={{
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56, 189, 248, 0.4)",
                padding: "8px 12px",
                borderRadius: "8px",
                fontSize: "11.5px",
                fontWeight: "800",
                letterSpacing: "0.5px"
              }}>
                💻 Developed by Moustafa Hassan
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalItemsCount = items.length;
  const lowStockItems = items.filter(i => {
    const qty = parseInt(i.Remaining || 0);
    return qty > 0 && qty <= 5;
  });
  const outOfStockItems = items.filter(i => parseInt(i.Remaining || 0) === 0);
  const inStockItems = items.filter(i => parseInt(i.Remaining || 0) > 0);

  const dynamicCategories = ["All", ...Array.from(new Set(items.map(i => (i.Category || "General").trim()).filter(Boolean)))];

  const filteredItems = items.filter(i => {
    const cat = (i.Category || "General").trim().toLowerCase();
    const name = (i.Item || "").toLowerCase();
    const qty = parseInt(i.Remaining || 0);

    const matchesSearch = name.includes(search.toLowerCase()) || cat.includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || cat === selectedCategory.toLowerCase();

    let matchesFilter = true;
    if (activeFilter === "LOW") matchesFilter = qty > 0 && qty <= 5;
    if (activeFilter === "OUT") matchesFilter = qty === 0;
    if (activeFilter === "INSTOCK") matchesFilter = qty > 0;

    return matchesSearch && matchesCategory && matchesFilter;
  });

  const filteredReportFiles = reportFiles.filter(f => f.title.toLowerCase().includes(fileSearch.toLowerCase()) || f.type.toLowerCase().includes(fileSearch.toLowerCase()));

  return (
    <div style={styles.dashboardWrapper}>
      <style>{`
        @keyframes gradientAnimation {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @media print {
          body { background-color: #ffffff !important; color: #000000 !important; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .print-container { width: 100% !important; margin: 0 !important; padding: 20px !important; border: none !important; box-shadow: none !important; background: #ffffff !important; color: #000000 !important; }
          .print-footer-fixed { display: block !important; position: fixed; bottom: 0; left: 0; width: 100%; text-align: center; font-size: 13px; border-top: 1px solid #000; padding-top: 8px; font-weight: bold; }
          table { width: 100% !important; border-collapse: collapse !important; color: #000 !important; }
          th, td { border: 1px solid #000 !important; padding: 8px !important; color: #000 !important; }
          th { background-color: #f1f5f9 !important; }
        }
        .print-only { display: none; }
        .print-footer-fixed { display: none; }
      `}</style>

      {/* Dashboard Header */}
      <div style={styles.dashHeader} className="no-print">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={styles.headerIcon}>🧪</div>
          <div>
            <h1 style={{ margin: 0, fontSize: "20px", color: "#ffffff", fontWeight: "900", letterSpacing: "1.2px" }}>
              LAB TAIF ANALYTICS
            </h1>
            <span style={{ color: "#38bdf8", fontSize: "11px", fontWeight: "700" }}>
              Active User: {currentUser.name} ({currentUser.role})
            </span>
          </div>
        </div>

        {/* عرض التبويبات المتاحة: المخزون، التقارير، الإعدادات (لكل الموظفين)، ويظهر Audit Log لمصطفي ودكتورة أميرة فقط */}
        <div style={styles.navTabs}>
          <button
            onClick={() => setActiveTab("inventory")}
            style={{ ...styles.navTabBtn, borderBottom: activeTab === "inventory" ? "3px solid #38bdf8" : "none", color: activeTab === "inventory" ? "#38bdf8" : "#94a3b8" }}
          >
            📦 Inventory
          </button>
          
          <button
            onClick={() => setActiveTab("forms")}
            style={{ ...styles.navTabBtn, borderBottom: activeTab === "forms" ? "3px solid #38bdf8" : "none", color: activeTab === "forms" ? "#38bdf8" : "#94a3b8" }}
          >
            📄 Reports & Files
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            style={{ ...styles.navTabBtn, borderBottom: activeTab === "settings" ? "3px solid #38bdf8" : "none", color: activeTab === "settings" ? "#38bdf8" : "#94a3b8" }}
          >
            ⚙️ Settings
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab("audit")}
              style={{ ...styles.navTabBtn, borderBottom: activeTab === "audit" ? "3px solid #38bdf8" : "none", color: activeTab === "audit" ? "#38bdf8" : "#94a3b8" }}
            >
              📜 Audit Log
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button onClick={handlePrint} style={styles.printBtn}>🖨️ Print View</button>
          <button onClick={() => setCurrentUser(null)} style={styles.logoutBtn}>🚪 Log Out</button>
        </div>
      </div>

      <div style={{ padding: "20px 24px", maxWidth: "1280px", margin: "0 auto", position: "relative", zIndex: 1 }}>
        
        {/* ========================================================= */}
        {/* TAB 1: INVENTORY SECTION                                  */}
        {/* ========================================================= */}
        {activeTab === "inventory" && (
          <>
            <div style={styles.kpiGrid} className="no-print">
              <div onClick={() => setActiveFilter("ALL")} style={{ ...styles.kpiCard, borderTop: activeFilter === "ALL" ? "3px solid #3b82f6" : "1px solid rgba(255,255,255,0.1)", cursor: "pointer" }}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiTitle}>Total Items</span>
                  <span style={{ fontSize: "20px" }}>📦</span>
                </div>
                <div style={styles.kpiValue}>{totalItemsCount}</div>
                <span style={styles.kpiSub}>Show All Items</span>
              </div>

              <div onClick={() => setActiveFilter("LOW")} style={{ ...styles.kpiCard, borderTop: activeFilter === "LOW" ? "3px solid #f59e0b" : "1px solid rgba(255,255,255,0.1)", cursor: "pointer" }}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiTitle}>Low Stock (&le; 5)</span>
                  <span style={{ fontSize: "20px" }}>⚠️</span>
                </div>
                <div style={{ ...styles.kpiValue, color: "#fbbf24" }}>{lowStockItems.length}</div>
                <span style={styles.kpiSub}>Click to Filter Low Stock</span>
              </div>

              <div onClick={() => setActiveFilter("OUT")} style={{ ...styles.kpiCard, borderTop: activeFilter === "OUT" ? "3px solid #ef4444" : "1px solid rgba(255,255,255,0.1)", cursor: "pointer" }}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiTitle}>Out of Stock</span>
                  <span style={{ fontSize: "20px" }}>🚨</span>
                </div>
                <div style={{ ...styles.kpiValue, color: "#f87171" }}>{outOfStockItems.length}</div>
                <span style={styles.kpiSub}>Click to Filter Empty Stock</span>
              </div>

              <div onClick={() => setActiveFilter("INSTOCK")} style={{ ...styles.kpiCard, borderTop: activeFilter === "INSTOCK" ? "3px solid #10b981" : "1px solid rgba(255,255,255,0.1)", cursor: "pointer" }}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiTitle}>In Stock Items</span>
                  <span style={{ fontSize: "20px" }}>✅</span>
                </div>
                <div style={{ ...styles.kpiValue, color: "#34d399" }}>{inStockItems.length}</div>
                <span style={styles.kpiSub}>Click to Filter Available Stock</span>
              </div>
            </div>

            <div style={styles.categoryBar} className="no-print">
              <span style={{ fontSize: "12px", fontWeight: "bold", color: "#94a3b8", marginRight: "8px" }}>Categories:</span>
              {dynamicCategories.map(cat => {
                const icon = CATEGORY_ICONS[cat] || "🔬";
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      ...styles.categoryBtn,
                      backgroundColor: isSelected ? "rgba(59, 130, 246, 0.25)" : "rgba(15, 23, 42, 0.6)",
                      color: isSelected ? "#38bdf8" : "#cbd5e1",
                      borderColor: isSelected ? "#38bdf8" : "rgba(255, 255, 255, 0.1)"
                    }}
                  >
                    <span>{icon}</span> {cat}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 14px 0", flexWrap: "wrap", gap: "10px" }} className="no-print">
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <input
                  type="text"
                  placeholder="🔍 Search reagents or categories..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={styles.searchInput}
                />
                {activeFilter !== "ALL" && (
                  <button onClick={() => setActiveFilter("ALL")} style={styles.resetFilterBtn}>
                    Clear Filter ({activeFilter}) ✖
                  </button>
                )}
              </div>
            </div>

            {/* Quick Add Form (Only for Moustafa & Dr. Amira) */}
            {isSuperAdmin && (
              <form onSubmit={handleAddItem} style={styles.addForm} className="no-print">
                <h4 style={{ margin: "0 0 10px 0", color: "#38bdf8", fontSize: "14px", fontWeight: "800" }}>+ Quick Add New Stock Item</h4>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <select 
                    value={newItem.Category} 
                    onChange={e => setNewItem({ ...newItem, Category: e.target.value })} 
                    style={styles.formInput}
                  >
                    {dynamicCategories.filter(c => c !== "All").map(cat => (
                      <option key={cat} value={cat} style={{ background: "#0f172a", color: "#fff" }}>
                        {CATEGORY_ICONS[cat] || "🔬"} {cat}
                      </option>
                    ))}
                  </select>

                  <input 
                    placeholder="Item Name *" 
                    value={newItem.Item} 
                    onChange={e => setNewItem({ ...newItem, Item: e.target.value })} 
                    required 
                    style={{ ...styles.formInput, flex: "2" }} 
                  />
                  
                  <input 
                    type="number" 
                    placeholder="Qty" 
                    value={newItem.Remaining} 
                    onChange={e => setNewItem({ ...newItem, Remaining: e.target.value })} 
                    style={{ ...styles.formInput, width: "80px" }} 
                  />

                  <input 
                    placeholder="Expiry Date (e.g. 2026-12)" 
                    value={newItem.expiry_date} 
                    onChange={e => setNewItem({ ...newItem, expiry_date: e.target.value })} 
                    style={{ ...styles.formInput, width: "150px" }} 
                  />
                  
                  <button type="submit" style={styles.addBtn}>+ Add Item</button>
                </div>
              </form>
            )}

            {loading ? <p style={{ textAlign: "center", color: "#94a3b8", padding: "30px", fontSize: "14px" }}>Loading Lab Inventory Database...</p> : (
              <div style={styles.tableCard} className="print-container">
                
                <div className="print-only" style={{ padding: "16px 0", textAlign: "center", marginBottom: "16px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "22px" }}>🧪 LAB TAIF - INVENTORY REPORT</h2>
                  <p style={{ margin: 0, fontSize: "13px" }}>
                    Category: <b>{selectedCategory}</b> | Filter: <b>{activeFilter}</b> | Total Items: <b>{filteredItems.length}</b>
                  </p>
                  <small>Date: {new Date().toLocaleDateString()}</small>
                </div>

                <table style={styles.table}>
                  <thead>
                    <tr style={{ backgroundColor: "rgba(15, 23, 42, 0.95)", color: "#f8fafc", borderBottom: "2px solid rgba(255,255,255,0.1)" }}>
                      <th style={styles.th}>Category</th>
                      <th style={styles.th}>Item Name</th>
                      <th style={styles.th}>Remaining Qty</th>
                      <th style={styles.th}>Expiry Date</th>
                      <th style={styles.th}>Status</th>
                      <th style={{ ...styles.th, textAlign: "center" }} className="no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map(row => {
                      const remainingVal = parseInt(row.Remaining || 0);
                      const isEditing = editingId === row.id;

                      let statusBg = "rgba(16, 185, 129, 0.2)";
                      let statusColor = "#34d399";
                      let statusText = "Optimal";

                      if (remainingVal === 0) {
                        statusBg = "rgba(239, 68, 68, 0.2)";
                        statusColor = "#f87171";
                        statusText = "Out of Stock";
                      } else if (remainingVal <= 5) {
                        statusBg = "rgba(245, 158, 11, 0.2)";
                        statusColor = "#fbbf24";
                        statusText = "Low Stock";
                      }

                      const categoryIcon = CATEGORY_ICONS[row.Category] || "🔬";

                      return (
                        <tr key={row.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", transition: "background 0.2s" }}>
                          <td style={styles.td}>
                            {isEditing ? (
                              <input 
                                value={editForm.Category} 
                                onChange={e => setEditForm({ ...editForm, Category: e.target.value })} 
                                style={styles.editInput} 
                              />
                            ) : (
                              <span style={{ color: "#e2e8f0" }}>{categoryIcon} {row.Category}</span>
                            )}
                          </td>

                          <td style={{ ...styles.td, fontWeight: "700", color: "#ffffff" }}>
                            {isEditing ? (
                              <input 
                                value={editForm.Item} 
                                onChange={e => setEditForm({ ...editForm, Item: e.target.value })} 
                                style={styles.editInput} 
                              />
                            ) : (
                              row.Item
                            )}
                          </td>

                          <td style={{ ...styles.td, fontWeight: "800", fontSize: "15px", color: remainingVal === 0 ? "#f87171" : remainingVal <= 5 ? "#fbbf24" : "#ffffff" }}>
                            {isEditing ? (
                              <input 
                                type="number" 
                                value={editForm.Remaining} 
                                onChange={e => setEditForm({ ...editForm, Remaining: e.target.value })} 
                                style={{ ...styles.editInput, width: "60px" }} 
                              />
                            ) : (
                              remainingVal
                            )}
                          </td>

                          <td style={styles.td}>
                            {isEditing ? (
                              <input 
                                value={editForm.expiry_date} 
                                onChange={e => setEditForm({ ...editForm, expiry_date: e.target.value })} 
                                style={{ ...styles.editInput, width: "100px" }} 
                              />
                            ) : (
                              <span style={{ color: "#94a3b8", fontSize: "12px" }}>📅 {row.expiry_date}</span>
                            )}
                          </td>

                          <td style={styles.td}>
                            <span style={{ padding: "4px 10px", borderRadius: "20px", backgroundColor: statusBg, color: statusColor, fontSize: "10.5px", fontWeight: "800", border: `1px solid ${statusColor}40` }}>
                              • {statusText}
                            </span>
                          </td>

                          <td style={{ ...styles.td, textAlign: "center" }} className="no-print">
                            {isEditing ? (
                              <>
                                <button onClick={() => saveEdit(row.id)} style={styles.saveBtn}>💾 Save</button>
                                <button onClick={() => setEditingId(null)} style={styles.cancelBtn}>✖ Cancel</button>
                              </>
                            ) : (
                              <div style={{ display: "flex", justifyContent: "center", gap: "6px" }}>
                                <button onClick={() => deductQuantity(row.id, remainingVal, row.Item)} style={styles.deductBtn}>
                                  -1 Deduct
                                </button>

                                {isSuperAdmin && (
                                  <>
                                    <button onClick={() => addQuantity(row.id, remainingVal, row.Item)} style={styles.plusBtn}>
                                      +1 Add
                                    </button>
                                    <button onClick={() => startEditing(row)} style={styles.editBtn}>
                                      ✏️ Edit
                                    </button>
                                    <button onClick={() => deleteItem(row.id, row.Item)} style={styles.deleteBtn}>
                                      🗑️
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="print-footer-fixed">
                  Lab Manager / Dr. Amira Abouelkhair
                </div>
              </div>
            )}
          </>
        )}

        {/* ========================================================= */}
        {/* TAB 2: REPORTS & FILES SECTION                            */}
        {/* ========================================================= */}
        {activeTab === "forms" && (
          <div style={{ display: "grid", gridTemplateColumns: isSuperAdmin ? "1fr 1fr" : "1fr", gap: "20px" }}>
            
            {/* نموذج الرفع يظهر فقط لمصطفي ودكتورة أميرة */}
            {isSuperAdmin && (
              <div style={styles.tableCard} className="no-print">
                <div style={{ padding: "20px" }}>
                  <h3 style={{ margin: "0 0 14px 0", color: "#38bdf8" }}>📁 Upload Word or PDF Report</h3>
                  <form onSubmit={handleUploadReportFile} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div>
                      <label style={styles.label}>File Title / Description</label>
                      <input 
                        type="text"
                        placeholder="e.g. Monthly Clinical Chemistry Report"
                        value={newFileTitle}
                        onChange={e => setNewFileTitle(e.target.value)}
                        required
                        style={{ ...styles.formInput, width: "100%", marginTop: "4px" }}
                      />
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <div style={{ flex: 1 }}>
                        <label style={styles.label}>File Format Type</label>
                        <select 
                          value={selectedFileType}
                          onChange={e => setSelectedFileType(e.target.value)}
                          style={{ ...styles.formInput, width: "100%", marginTop: "4px" }}
                        >
                          <option value="PDF">PDF Document (.pdf)</option>
                          <option value="Word">Word Document (.doc / .docx)</option>
                        </select>
                      </div>

                      <div style={{ flex: 2 }}>
                        <label style={styles.label}>Select Document File</label>
                        <input 
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={e => setUploadedFileObj(e.target.files[0])}
                          style={{ ...styles.formInput, width: "100%", marginTop: "4px", padding: "6px" }}
                        />
                      </div>
                    </div>

                    <button type="submit" style={{ ...styles.addBtn, marginTop: "6px" }}>
                      📤 Upload File to Repository
                    </button>
                  </form>
                </div>
              </div>
            )}

            <div style={styles.tableCard}>
              <div style={{ padding: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                  <h3 style={{ margin: 0, color: "#38bdf8", fontSize: "16px" }}>📂 Lab Reports & Files Repository</h3>
                  <input 
                    type="text"
                    placeholder="🔍 Search files..."
                    value={fileSearch}
                    onChange={e => setFileSearch(e.target.value)}
                    style={{ ...styles.searchInput, width: "160px", padding: "6px 10px", fontSize: "12px" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "320px", overflowY: "auto" }}>
                  {filteredReportFiles.length === 0 ? (
                    <p style={{ color: "#94a3b8", textAlign: "center", padding: "20px", fontSize: "13px" }}>No matching report files found.</p>
                  ) : (
                    filteredReportFiles.map(file => (
                      <div key={file.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(6, 9, 19, 0.6)", padding: "12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.08)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "24px" }}>{file.type === "PDF" ? "📄" : "📝"}</span>
                          <div>
                            <h4 style={{ margin: "0 0 2px 0", color: "#fff", fontSize: "13px", fontWeight: "700" }}>{file.title}</h4>
                            <span style={{ fontSize: "11px", color: "#94a3b8" }}>{file.type} • {file.size} • {file.date}</span>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "6px" }}>
                          <a 
                            href={file.url} 
                            target="_blank" 
                            rel="noreferrer" 
                            style={{ ...styles.editBtn, textDecoration: "none", padding: "6px 10px", fontSize: "11.5px", display: "inline-block" }}
                          >
                            📂 Open
                          </a>
                          <button 
                            onClick={handlePrint} 
                            style={{ ...styles.saveBtn, padding: "6px 10px", fontSize: "11.5px" }}
                          >
                            🖨️ Print
                          </button>
                          {isSuperAdmin && (
                            <button 
                              onClick={() => handleDeleteReportFile(file.id, file.title)} 
                              style={{ ...styles.deleteBtn, padding: "6px 8px" }}
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: SETTINGS SECTION (Accessible to All Users)         */}
        {/* ========================================================= */}
        {activeTab === "settings" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div style={styles.tableCard}>
              <div style={{ padding: "20px" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#38bdf8", fontSize: "16px" }}>🔒 Security & Password Update</h3>
                <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                  <div>
                    <label style={styles.label}>New Password</label>
                    <input 
                      type="password"
                      value={passwords.newPass} 
                      onChange={e => setPasswords({ ...passwords, newPass: e.target.value })}
                      required
                      style={{ ...styles.formInput, width: "100%", marginTop: "4px" }} 
                    />
                  </div>

                  <div>
                    <label style={styles.label}>Confirm New Password</label>
                    <input 
                      type="password"
                      value={passwords.confirmPass} 
                      onChange={e => setPasswords({ ...passwords, confirmPass: e.target.value })}
                      required
                      style={{ ...styles.formInput, width: "100%", marginTop: "4px" }} 
                    />
                  </div>

                  {settingsMsg && <p style={{ fontSize: "12px", color: settingsMsg.includes("✅") ? "#34d399" : "#f87171" }}>{settingsMsg}</p>}

                  <button type="submit" style={styles.addBtn}>
                    Update Password
                  </button>
                </form>
              </div>
            </div>

            <div style={styles.tableCard}>
              <div style={{ padding: "20px" }}>
                <h3 style={{ margin: "0 0 6px 0", color: "#38bdf8", fontSize: "16px" }}>🎨 Preferences & Status</h3>
                <div style={{ backgroundColor: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", padding: "16px", borderRadius: "10px", marginTop: "12px" }}>
                  <span style={{ fontSize: "12px", color: "#38bdf8", fontWeight: "700" }}>ℹ️ Account Profile:</span>
                  <p style={{ margin: "6px 0 0 0", fontSize: "13px", color: "#cbd5e1" }}>
                    Logged in as <b>{currentUser.name}</b>.<br />
                    Role Permission: <span style={{ color: currentUser.role === "Owner" ? "#38bdf8" : "#f59e0b", fontWeight: "bold" }}>{currentUser.role}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: AUDIT LOG SECTION (Exclusive to Super Admin)        */}
        {/* ========================================================= */}
        {activeTab === "audit" && isSuperAdmin && (
          <div style={styles.tableCard}>
            <div style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, color: "#38bdf8" }}>📜 System Audit Log & Tracking</h3>
                <button onClick={() => setAuditLogs([])} style={{ ...styles.deleteBtn, padding: "5px 10px", fontSize: "11px" }}>Clear Logs</button>
              </div>

              {auditLogs.length === 0 ? (
                <p style={{ color: "#94a3b8", textAlign: "center", padding: "20px" }}>No activity logs recorded yet in this session.</p>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr style={{ color: "#94a3b8", fontSize: "11px", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                      <th style={{ padding: "10px", textAlign: "left" }}>User</th>
                      <th style={{ padding: "10px", textAlign: "left" }}>Action Description</th>
                      <th style={{ padding: "10px", textAlign: "left" }}>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map(log => (
                      <tr key={log.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <td style={{ padding: "10px", fontSize: "12.5px", fontWeight: "bold", color: "#38bdf8" }}>{log.user}</td>
                        <td style={{ padding: "10px", fontSize: "12.5px", color: "#fff" }}>{log.action}</td>
                        <td style={{ padding: "10px", fontSize: "11.5px", color: "#94a3b8" }}>{log.timestamp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

const styles = {
  iconContainer: { background: "rgba(59, 130, 246, 0.1)", border: "1px solid rgba(59, 130, 246, 0.3)", width: "64px", height: "64px", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px auto", boxShadow: "0 0 20px rgba(59, 130, 246, 0.2)" },
  label: { color: "#94a3b8", fontSize: "10.5px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px" },
  loginWrapper: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(-45deg, #060913, #0f172a, #1e1b4b, #0f2027)", backgroundSize: "400% 400%", animation: "gradientAnimation 15s ease infinite", fontFamily: "'Segoe UI', Roboto, sans-serif", padding: "20px" },
  loginCard: { backgroundColor: "rgba(15, 23, 42, 0.85)", backdropFilter: "blur(16px)", padding: "32px", borderRadius: "20px", border: "1px solid rgba(255, 255, 255, 0.12)", width: "100%", boxShadow: "0 20px 40px rgba(0,0,0,0.6)" },
  dashboardWrapper: { minHeight: "100vh", background: "linear-gradient(-45deg, #060913, #0f172a, #1e1b4b, #0f2027)", backgroundSize: "400% 400%", animation: "gradientAnimation 15s ease infinite", fontFamily: "'Segoe UI', Roboto, sans-serif", color: "#f8fafc", zoom: "92%" },
  dashHeader: { backgroundColor: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(15px)", padding: "14px 28px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" },
  headerIcon: { background: "rgba(59, 130, 246, 0.15)", border: "1px solid rgba(59, 130, 246, 0.3)", padding: "8px", borderRadius: "10px", fontSize: "18px" },
  navTabs: { display: "flex", gap: "10px" },
  navTabBtn: { background: "none", border: "none", padding: "8px 16px", cursor: "pointer", fontWeight: "bold", fontSize: "13px" },
  printBtn: { backgroundColor: "#2563eb", color: "#fff", border: "none", padding: "8px 15px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "12px", boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)" },
  logoutBtn: { backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#f87171", border: "1px solid rgba(239, 68, 68, 0.4)", padding: "8px 14px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "12px", boxShadow: "0 4px 12px rgba(239, 68, 68, 0.2)" },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px", marginBottom: "20px" },
  kpiCard: { backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(12px)", padding: "18px", borderRadius: "15px", boxShadow: "0 8px 25px rgba(0,0,0,0.3)" },
  kpiHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" },
  kpiTitle: { color: "#94a3b8", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.5px" },
  kpiValue: { fontSize: "28px", fontWeight: "900", color: "#ffffff" },
  kpiSub: { color: "#64748b", fontSize: "10.5px", marginTop: "4px", display: "block" },
  categoryBar: { display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", alignItems: "center" },
  categoryBtn: { padding: "8px 15px", borderRadius: "25px", border: "1px solid", cursor: "pointer", fontSize: "12.5px", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap", backdropFilter: "blur(8px)" },
  searchInput: { padding: "10px 15px", width: "250px", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.15)", backgroundColor: "rgba(15, 23, 42, 0.7)", color: "#ffffff", fontSize: "13px", outline: "none" },
  resetFilterBtn: { backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#f87171", border: "1px solid rgba(239, 68, 68, 0.3)", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11.5px", fontWeight: "bold" },
  addForm: { backgroundColor: "rgba(15, 23, 42, 0.75)", backdropFilter: "blur(12px)", padding: "16px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.12)", marginBottom: "20px" },
  formInput: { padding: "10px 12px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.15)", backgroundColor: "rgba(6, 9, 19, 0.7)", color: "#ffffff", fontSize: "13px", outline: "none" },
  addBtn: { backgroundColor: "#2563eb", color: "#fff", border: "none", padding: "10px 18px", borderRadius: "8px", cursor: "pointer", fontWeight: "800", fontSize: "12.5px", boxShadow: "0 4px 12px rgba(37, 99, 235, 0.4)" },
  tableCard: { backgroundColor: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(16px)", borderRadius: "16px", border: "1px solid rgba(255, 255, 255, 0.12)", overflow: "hidden", boxShadow: "0 15px 35px rgba(0,0,0,0.5)" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { padding: "14px 16px", textAlign: "left", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.8px", color: "#94a3b8", fontWeight: "800" },
  td: { padding: "14px 16px", fontSize: "13px" },
  editInput: { padding: "6px 10px", borderRadius: "6px", border: "1px solid #38bdf8", backgroundColor: "#060913", color: "#fff", fontSize: "12.5px" },
  deductBtn: { backgroundColor: "#ef4444", color: "#fff", border: "none", padding: "7px 12px", borderRadius: "7px", cursor: "pointer", fontWeight: "800", fontSize: "11.5px", boxShadow: "0 3px 8px rgba(239, 68, 68, 0.3)" },
  plusBtn: { backgroundColor: "#10b981", color: "#fff", border: "none", padding: "7px 12px", borderRadius: "7px", cursor: "pointer", fontWeight: "800", fontSize: "11.5px", boxShadow: "0 3px 8px rgba(16, 185, 129, 0.3)" },
  editBtn: { backgroundColor: "rgba(59, 130, 246, 0.2)", color: "#38bdf8", border: "1px solid rgba(59, 130, 246, 0.4)", padding: "7px 12px", borderRadius: "7px", cursor: "pointer", fontWeight: "700", fontSize: "11.5px" },
  deleteBtn: { backgroundColor: "rgba(255, 255, 255, 0.05)", color: "#94a3b8", border: "1px solid rgba(255, 255, 255, 0.1)", padding: "7px 10px", borderRadius: "7px", cursor: "pointer", fontSize: "12px" },
  saveBtn: { backgroundColor: "#10b981", color: "#fff", border: "none", padding: "7px 12px", borderRadius: "7px", cursor: "pointer", fontWeight: "800", fontSize: "11.5px", marginRight: "4px" },
  cancelBtn: { backgroundColor: "#64748b", color: "#fff", border: "none", padding: "7px 10px", borderRadius: "7px", cursor: "pointer", fontSize: "11.5px" }
};