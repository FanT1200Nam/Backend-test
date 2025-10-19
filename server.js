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
  let major = null;
  if (user.role === "doctor") {
    idbacsi = user.id;
    major = user.major;
  }
  res.json({
    message: "Đăng nhập thành công",
    token,
    role: user.role,
    idbacsi,
    major,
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
      status: "Đang chờ",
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

// 🟡 CẬP NHẬT TRẠNG THÁI HỦY LỊCH KHÁM
app.delete("/bookings/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const bookings = await readBookings();
    const index = bookings.findIndex((b) => b.id === id);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch hẹn cần hủy" });
    }

    // ✅ Chỉ cập nhật trạng thái
    bookings[index].status = "Đã hủy";
    await writeBookings(bookings);

    res.json({
      success: true,
      message: "Đã cập nhật trạng thái 'Đã hủy' thành công",
    });
  } catch (err) {
    console.error("Lỗi khi hủy lịch:", err);
    res
      .status(500)
      .json({ success: false, message: "Lỗi server khi cập nhật trạng thái" });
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

//Cập nhật booking
app.put("/bookings/:id", async (req, res) => {
  try {
    const data = await fs.readFile("bookings.json", "utf8");
    const bookings = JSON.parse(data);
    const id = parseInt(req.params.id);
    const index = bookings.findIndex((b) => b.id === id);

    if (index === -1)
      return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });

    // Gộp thông tin mới
    bookings[index] = { ...bookings[index], ...req.body };

    await fs.writeFile("bookings.json", JSON.stringify(bookings, null, 2));

    res.json({ success: true, message: "Cập nhật lịch hẹn thành công" });
  } catch (err) {
    console.error("Lỗi khi cập nhật:", err);
    res.status(500).json({ message: "Lỗi server khi cập nhật lịch hẹn" });
  }
});

// 🟢 CẬP NHẬT TRẠNG THÁI LỊCH KHÁM (VD: Đã xác nhận, Đã hủy, Đang chờ)
app.put("/bookings-status/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    const bookings = await readBookings();
    const index = bookings.findIndex((b) => b.id === id);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch hẹn" });
    }

    bookings[index].status = status || "Đang chờ";
    await writeBookings(bookings);

    res.json({
      success: true,
      message: `Cập nhật trạng thái thành '${bookings[index].status}' thành công`,
    });
  } catch (err) {
    console.error("Lỗi khi cập nhật trạng thái:", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// ====== LẤY DANH SÁCH BÁC SĨ ======
app.get("/doctors", async (req, res) => {
  try {
    const users = await readUsers();
    const doctors = users.filter((u) => u.role === "doctor");
    res.json(doctors);
  } catch (err) {
    console.error("Lỗi khi lấy danh sách bác sĩ:", err);
    res.status(500).json({ message: "Lỗi server khi lấy danh sách bác sĩ" });
  }
});

// ====== CẬP NHẬT THÔNG TIN BÁC SĨ ======
app.put("/doctors/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, major, password } = req.body;

    const users = await readUsers();
    const index = users.findIndex(
      (u) => u.id === Number(id) && u.role === "doctor"
    );
    if (index === -1)
      return res.status(404).json({ message: "Không tìm thấy bác sĩ" });

    if (name) users[index].name = name;
    if (email) users[index].email = email;
    if (major) users[index].major = major;

    // Nếu người dùng nhập mật khẩu mới thì mã hóa
    if (password) {
      users[index].password = await bcrypt.hash(password, 10);
    }

    await writeUsers(users);
    res.json({
      success: true,
      message: "Cập nhật thông tin bác sĩ thành công",
    });
  } catch (err) {
    console.error("Lỗi khi cập nhật bác sĩ:", err);
    res.status(500).json({ message: "Lỗi server khi cập nhật bác sĩ" });
  }
});

// ====== XÓA BÁC SĨ ======
app.delete("/doctors/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const users = await readUsers();

    const index = users.findIndex(
      (u) => u.id === Number(id) && u.role === "doctor"
    );
    if (index === -1) {
      return res.status(404).json({ message: "Không tìm thấy bác sĩ cần xóa" });
    }

    users.splice(index, 1);
    await writeUsers(users);

    res.json({ success: true, message: "Xóa bác sĩ thành công!" });
  } catch (err) {
    console.error("Lỗi khi xóa bác sĩ:", err);
    res.status(500).json({ message: "Lỗi server khi xóa bác sĩ" });
  }
});

// ====== THÊM BÁC SĨ ======
app.post("/doctors", async (req, res) => {
  try {
    const { name, email, password, specialization } = req.body;
    if (!name || !email || !password || !specialization) {
      return res.status(400).json({ message: "Thiếu thông tin bác sĩ" });
    }

    const users = await readUsers();
    if (users.find((u) => u.email === email)) {
      return res.status(400).json({ message: "Email đã tồn tại" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newDoctor = {
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      specialization,
      role: "doctor",
    };

    users.push(newDoctor);
    await writeUsers(users);

    res.json({ success: true, doctor: newDoctor });
  } catch (err) {
    console.error("Lỗi khi thêm bác sĩ:", err);
    res.status(500).json({ message: "Lỗi server khi thêm bác sĩ" });
  }
});

// ====== LẤY DANH SÁCH USER ======
app.get("/users", async (req, res) => {
  try {
    const users = await readUsers();
    const normalUsers = users.filter((u) => u.role === "user");
    res.json(normalUsers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi tải danh sách người dùng" });
  }
});

// ====== THÊM USER ======
app.post("/users", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Thiếu thông tin" });

    const users = await readUsers();
    if (users.find((u) => u.email === email))
      return res.status(400).json({ message: "Email đã tồn tại" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now(),
      name,
      email,
      password: hashedPassword,
      role: "user",
    };

    users.push(newUser);
    await writeUsers(users);
    res.json({ success: true, user: newUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server khi thêm người dùng" });
  }
});

// ====== CẬP NHẬT USER ======
app.put("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;
    const users = await readUsers();

    const index = users.findIndex((u) => u.id == id && u.role === "user");
    if (index === -1)
      return res.status(404).json({ message: "Không tìm thấy người dùng" });

    users[index].name = name;
    users[index].email = email;
    if (password) users[index].password = await bcrypt.hash(password, 10);

    await writeUsers(users);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi cập nhật người dùng" });
  }
});

// ====== XÓA USER ======
app.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const users = await readUsers();
    const newUsers = users.filter((u) => !(u.id == id && u.role === "user"));
    if (newUsers.length === users.length)
      return res.status(404).json({ message: "Không tìm thấy người dùng" });

    await writeUsers(newUsers);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server khi xóa người dùng" });
  }
});

// ====== CHẠY SERVER ======
const PORT = 5000;
app.listen(PORT, () =>
  console.log(`✅ Server chạy tại http://localhost:${PORT}`)
);
