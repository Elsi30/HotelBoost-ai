(() => {
  const config = window.HOTELBOOST_CONFIG;
  if (!config || !window.supabase) {
    console.error("HotelBoost booking feature: Supabase configuration is missing.");
    return;
  }

  const db = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
  const appArea = document.getElementById("appArea");
  const tabs = document.querySelector(".tabs");
  if (!appArea || !tabs) return;

  if (document.getElementById("booking")) return;

  const tab = document.createElement("button");
  tab.type = "button";
  tab.className = "tab";
  tab.textContent = "Booking inquiries";
  tab.dataset.target = "booking";
  tabs.appendChild(tab);

  const panel = document.createElement("section");
  panel.id = "booking";
  panel.className = "panel hidden";
  panel.innerHTML = `
    <h2>Booking inquiries</h2>
    <p>Collect guest requests for your team to review. Saving a request does not confirm a reservation or check room availability.</p>
    <form id="bookingForm">
      <label>Guest name *</label>
      <input id="guestName" required maxlength="120" placeholder="Guest name">
      <label>Phone or email</label>
      <input id="guestContact" maxlength="160" placeholder="Guest contact">
      <label>Check-in</label>
      <input id="checkIn" type="date">
      <label>Check-out</label>
      <input id="checkOut" type="date">
      <label>Number of guests</label>
      <input id="guestCount" type="number" min="1" max="50" value="1" required>
      <label>Room type</label>
      <input id="roomType" maxlength="120" placeholder="e.g. Double room">
      <label>Guest message</label>
      <textarea id="guestMessage" rows="3" maxlength="2000" placeholder="Guest's request or questions"></textarea>
      <button type="submit">Save inquiry</button>
      <p id="bookingNotice" role="status"></p>
    </form>
    <hr>
    <h3>Received inquiries</h3>
    <div id="inquiryList">Loading inquiries…</div>
  `;
  appArea.appendChild(panel);

  // Connect the new tab to the same panel navigation used by the app.
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => {
        p.classList.remove("active");
        p.classList.add("hidden");
    });

    tab.classList.add("active");
    panel.classList.remove("hidden");
    panel.classList.add("active");

    loadInquiries();
});

  const form = document.getElementById("bookingForm");
  const notice = document.getElementById("bookingNotice");
  const list = document.getElementById("inquiryList");

  async function currentUser() {
    const { data, error } = await db.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error("Please sign in again to manage inquiries.");
    return data.user;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  async function loadInquiries() {
    try {
      const user = await currentUser();
      const { data, error } = await db
        .from("booking_inquiries")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;

      if (!data || data.length === 0) {
        list.textContent = "No inquiries yet.";
        return;
      }

      list.innerHTML = data.map(item => `
        <article class="inquiry-item" style="border:1px solid #ddd;border-radius:10px;padding:12px;margin:12px 0">
          <strong>${escapeHtml(item.guest_name)}</strong>
          <p>${escapeHtml(item.guest_contact || "No contact supplied")}</p>
          <p>Dates: ${escapeHtml(item.check_in || "Not specified")} to ${escapeHtml(item.check_out || "Not specified")}</p>
          <p>Guests: ${escapeHtml(item.guests)} · Room: ${escapeHtml(item.room_type || "Not specified")}</p>
          <p>${escapeHtml(item.message || "")}</p>
          <label>Status</label>
          <select data-inquiry-id="${escapeHtml(item.id)}" class="inquiry-status">
            ${["New", "Contacted", "Closed"].map(status =>
              `<option value="${status}" ${item.status === status ? "selected" : ""}>${status}</option>`
            ).join("")}
          </select>
          <small>Received: ${escapeHtml(new Date(item.created_at).toLocaleString())}</small>
        </article>
      `).join("");

      list.querySelectorAll(".inquiry-status").forEach(select => {
        select.addEventListener("change", async () => {
          try {
            const { error } = await db.from("booking_inquiries")
              .update({ status: select.value })
              .eq("id", select.dataset.inquiryId);
            if (error) throw error;
            notice.textContent = "Inquiry status updated.";
          } catch (err) {
            notice.textContent = err.message || "Could not update status.";
          }
        });
      });
    } catch (err) {
      list.textContent = err.message || "Could not load inquiries.";
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    notice.textContent = "Saving…";
    try {
      const user = await currentUser();
      const checkIn = document.getElementById("checkIn").value || null;
      const checkOut = document.getElementById("checkOut").value || null;
      const guests = Number(document.getElementById("guestCount").value);
      if (checkIn && checkOut && checkOut <= checkIn) {
        throw new Error("Check-out must be later than check-in.");
      }
      if (!Number.isInteger(guests) || guests < 1 || guests > 50) {
        throw new Error("Guest count must be between 1 and 50.");
      }

      const record = {
        user_id: user.id,
        guest_name: document.getElementById("guestName").value.trim(),
        guest_contact: document.getElementById("guestContact").value.trim() || null,
        check_in: checkIn,
        check_out: checkOut,
        guests,
        room_type: document.getElementById("roomType").value.trim() || null,
        message: document.getElementById("guestMessage").value.trim() || null,
        status: "New"
      };
      if (!record.guest_name) throw new Error("Please enter the guest name.");

      const { error } = await db.from("booking_inquiries").insert(record);
      if (error) throw error;
      form.reset();
      document.getElementById("guestCount").value = "1";
      notice.textContent = "Inquiry saved. This is a request, not a confirmed reservation.";
      await loadInquiries();
    } catch (err) {
      notice.textContent = err.message || "Could not save inquiry.";
    }
  });

  db.auth.onAuthStateChange((event, session) => {
    if (session) loadInquiries();
    else list.textContent = "Sign in to view booking inquiries.";
  });

  db.auth.getSession().then(({ data }) => {
    if (data.session) loadInquiries();
    else list.textContent = "Sign in to view booking inquiries.";
  });
})();
