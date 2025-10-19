const express = require("express");
const cors = require("cors");
const fs = require("fs").promises;
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const USERS_FILE = path.join(__dirname, "users.json");
const JWT_SECRET = "dev_secret_key";

// ====== HÀM ĐỌC & GHI FILE NGƯỜI DÙNG ======
async function readUsers() {
  try {
    const data = await fs.readFile(USERS_FILE, "utf8");
    return JSON.parse(data || "[]");
  } catch {
    await fs.writeFile(USERS_FILE, "[]");
    return [];
  }
}

async function writeUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

// ====== ĐĂNG KÝ ======
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  const users = await readUsers();

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ message: "Email đã tồn tại" });
  }

  const hashed = await bcrypt.hash(password, 10);
  const newUser = {
    id: Date.now(),
    name,
    email,
    password: hashed,
    role: "user",
  };
  users.push(newUser);
  await writeUsers(users);

  res.json({ message: "Đăng ký thành công" });
});

// ====== ĐĂNG NHẬP ======
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const users = await readUsers();
  const user = users.find((u) => u.email === email);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    {
      expiresIn: "1h",
    }
  );

  let idbacsi = null;
  if (user.role === "doctor") {
    idbacsi = user.id;
  }
  res.json({
    message: "Đăng nhập thành công",
    token,
    role: user.role,
    idbacsi,
  });
});

// ====== PROFILE TEST TOKEN ======
app.get("/profile", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Thiếu token" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ message: "Xác thực thành công", user: decoded });
  } catch {
    res.status(401).json({ message: "Token không hợp lệ" });
  }
});

// ====== QUÊN MẬT KHẨU (chỉ kiểm tra email tồn tại) ======
app.post("/forgot-password", async (req, res) => {
  const { email } = req.body;
  const users = await readUsers();
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Email không tồn tại trong hệ thống",
    });
  }

  // Nếu tồn tại email → trả về success true
  return res.json({
    success: true,
    message: "Email hợp lệ. Tiếp tục đến bước đặt lại mật khẩu.",
  });
});

// ====== ĐẶT LẠI MẬT KHẨU ======
app.post("/reset-password", async (req, res) => {
  const { email, newPassword } = req.body;
  const users = await readUsers();
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(404).json({ message: "Email không tồn tại" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await writeUsers(users);

  res.json({ message: "Đặt lại mật khẩu thành công!" });
});

// ====== LƯU ĐƠN ĐẶT KHÁM ======
const BOOKINGS_FILE = path.join(__dirname, "bookings.json");

// Đọc file đặt khám
async function readBookings() {
  try {
    const data = await fs.readFile(BOOKINGS_FILE, "utf8");
    return JSON.parse(data || "[]");
  } catch {
    await fs.writeFile(BOOKINGS_FILE, "[]");
    return [];
  }
}

// Ghi file đặt khám
async function writeBookings(bookings) {
  await fs.writeFile(BOOKINGS_FILE, JSON.stringify(bookings, null, 2));
}

// Tạo mới đơn đặt khám
app.post("/bookings", async (req, res) => {
  console.log(req.body);
  try {
    const {
      name,
      email,
      phone,
      date,
      time,
      department,
      note,
      namsinh,
      gioitinh,
      thanhpho,
      xahuyen,
      diachi,
      diachikham,
      bacsi,
      idbacsi,
      lydokham,
      tongchiphi,
      nguoidatlich_ten,
      nguoidatlich_sdt,
      emailUser,
    } = req.body;

    if (!name || !email || !phone || !date || !time || !department) {
      return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });
    }

    const bookings = await readBookings();

    const newBooking = {
      id: Date.now(),
      name,
      email,
      phone,
      date,
      time,
      department,
      note: note || "",
      namsinh: namsinh || "",
      gioitinh: gioitinh || "",
      thanhpho: thanhpho || "",
      xahuyen: xahuyen || "",
      diachi: diachi || "",
      diachikham: diachikham || "",
      bacsi: bacsi || "",
      idbacsi: idbacsi || "",
      lydokham: lydokham || "",
      tongchiphi: tongchiphi || "",
      nguoidatlich_ten: nguoidatlich_ten || "",
      nguoidatlich_sdt: nguoidatlich_sdt || "",
      emailUser: emailUser || "",
      createdAt: new Date().toISOString(),
    };

    bookings.push(newBooking);
    await writeBookings(bookings);

    res.json({
      success: true,
      message: "Đặt khám thành công!",
      booking: newBooking,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// Lấy danh sách đơn đặt khám (test/admin)
app.get("/bookings", async (req, res) => {
  try {
    const bookings = await readBookings();
    res.json(bookings);
  } catch {
    res.status(500).json({ message: "Không thể đọc danh sách" });
  }
});

// ====================== LẤY DANH SÁCH BOOKING THEO EMAIL USER ======================
app.get("/bookings/:emailUser", async (req, res) => {
  try {
    const { emailUser } = req.params;
    const bookings = await readBookings();

    // Lọc ra các booking có emailUser trùng khớp
    const userBookings = bookings.filter(
      (b) => b.emailUser && b.emailUser === emailUser
    );

    res.json(userBookings);
  } catch (err) {
    console.error("Lỗi khi lấy danh sách booking:", err);
    res.status(500).json({ message: "Lỗi server khi lấy danh sách đặt lịch" });
  }
});

// 🟥 HỦY LỊCH KHÁM
app.delete("/bookings/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const bookings = await readBookings();
    const newList = bookings.filter((b) => b.id !== id);
    await writeBookings(newList);
    res.json({ success: true, message: "Đã hủy lịch hẹn thành công" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// Lấy danh sách booking theo id bác sĩ
app.get("/bookings-doctor/:idbacsi", async (req, res) => {
  try {
    const idbacsi = Number(req.params.idbacsi);
    const bookings = await readBookings();

    const doctorBookings = bookings.filter((b) => b.idbacsi === idbacsi);

    res.json(doctorBookings);
  } catch (err) {
    console.error("Lỗi khi lấy danh sách booking của bác sĩ:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
});

// ====== CHẠY SERVER ======
const PORT = 5000;
app.listen(PORT, () =>
  console.log(`✅ Server chạy tại http://localhost:${PORT}`)
);
