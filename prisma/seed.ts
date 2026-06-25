import "dotenv/config";
import { PrismaClient, UserRole, SeatClass } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const urlString = process.env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/db_maskapai";
const parsedUrl = new URL(urlString);
const dbConfig = {
  host: parsedUrl.hostname || "127.0.0.1",
  port: parsedUrl.port ? parseInt(parsedUrl.port) : 3306,
  user: parsedUrl.username || "root",
  password: decodeURIComponent(parsedUrl.password || ""),
  database: parsedUrl.pathname.replace("/", "") || "db_maskapai",
};

const adapter = new PrismaMariaDb(dbConfig);
const prisma = new PrismaClient({
  adapter,
  log: ["error"],
});

async function main() {
  console.log("Mulai melakukan seeding data...");

  // 1. Bersihkan database lama (jika ada) demi kebersihan data uji
  // Kita hapus dalam urutan yang tepat untuk menghindari pelanggaran kekangan kunci asing (Foreign Key constraints)
  await prisma.payment.deleteMany();
  await prisma.passenger.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.airplane.deleteMany();
  await prisma.airline.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.user.deleteMany();

  console.log("Database dibersihkan.");

  // 2. Buat Pengguna (Users)
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync("password123", salt);

  const admin = await prisma.user.create({
    data: {
      name: "Super Admin Maskapai",
      email: "admin@mail.com",
      password: hashedPassword,
      role: UserRole.admin,
      email_verified_at: new Date(),
    },
  });

  const staff = await prisma.user.create({
    data: {
      name: "Ticketing Staff Officer",
      email: "staff@mail.com",
      password: hashedPassword,
      role: UserRole.staff,
      email_verified_at: new Date(),
    },
  });

  const manager = await prisma.user.create({
    data: {
      name: "Executive Manager",
      email: "manager@mail.com",
      password: hashedPassword,
      role: UserRole.manager,
      email_verified_at: new Date(),
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Budi Santoso",
      email: "customer@mail.com",
      password: hashedPassword,
      role: UserRole.customer,
      email_verified_at: new Date(),
    },
  });

  console.log("Pengguna (Users) berhasil dibuat:");
  console.log(`- Admin: ${admin.email}`);
  console.log(`- Staff: ${staff.email}`);
  console.log(`- Manager: ${manager.email}`);
  console.log(`- Customer: ${customer.email}`);

  // 3. Buat Bandara (Airports)
  const airportsData = [
    { name: "Soekarno-Hatta International Airport", city: "Jakarta/Tangerang", country: "Indonesia", iata_code: "CGK" },
    { name: "Juanda International Airport", city: "Surabaya", country: "Indonesia", iata_code: "SUB" },
    { name: "Ngurah Rai International Airport", city: "Bali/Denpasar", country: "Indonesia", iata_code: "DPS" },
    { name: "Kuala Namu International Airport", city: "Medan", country: "Indonesia", iata_code: "KNO" },
    { name: "Yogyakarta International Airport", city: "Yogyakarta", country: "Indonesia", iata_code: "YIA" },
  ];

  const airports = [];
  for (const item of airportsData) {
    const airport = await prisma.airport.create({ data: item });
    airports.push(airport);
  }
  console.log(`Berhasil membuat ${airports.length} bandara.`);

  // 4. Buat Maskapai (Airlines)
  const airlinesData = [
    { name: "Garuda Indonesia", code: "GA", logo: "/logos/garuda.png", description: "Maskapai nasional pembawa bendera Indonesia kelas premium." },
    { name: "Lion Air", code: "JT", logo: "/logos/lion.png", description: "Maskapai bertarif rendah (LCC) terbesar di Indonesia." },
    { name: "Citilink", code: "QG", logo: "/logos/citilink.png", description: "Anak perusahaan Garuda Indonesia untuk penerbangan hemat." },
  ];

  const airlines = [];
  for (const item of airlinesData) {
    const airline = await prisma.airline.create({ data: item });
    airlines.push(airline);
  }
  console.log(`Berhasil membuat ${airlines.length} maskapai.`);

  // 5. Buat Armada Pesawat (Airplanes) & Kursi (Seats)
  const airplanesData = [
    { airline_id: airlines[0].id, model: "Boeing 737-800", registration_number: "PK-GFA", capacity: 0 },
    { airline_id: airlines[1].id, model: "Boeing 737-900ER", registration_number: "PK-LFA", capacity: 0 },
    { airline_id: airlines[2].id, model: "Airbus A320-200", registration_number: "PK-CFA", capacity: 0 },
  ];

  const airplanes = [];
  for (const item of airplanesData) {
    const airplane = await prisma.airplane.create({ data: item });
    airplanes.push(airplane);
  }
  console.log(`Berhasil membuat ${airplanes.length} armada pesawat.`);

  // Generator Kursi Uji
  console.log("Memulai konfigurasi kursi pesawat...");

  // Konfigurasi kursi Garuda Indonesia (PK-GFA):
  // Baris 1-2: First Class (A, B, C, D)
  // Baris 3-5: Business Class (A, B, C, D)
  // Baris 6-15: Economy Class (A, B, C, D, E, F)
  const gaSeats = [];
  const gaCols = ["A", "B", "C", "D", "E", "F"];
  for (let r = 1; r <= 15; r++) {
    const seatClass = r <= 2 ? SeatClass.first : r <= 5 ? SeatClass.business : SeatClass.economy;
    const cols = seatClass === SeatClass.economy ? gaCols : ["A", "B", "C", "D"];
    for (const col of cols) {
      gaSeats.push({
        airplane_id: airplanes[0].id,
        seat_number: `${r}${col}`,
        class: seatClass,
      });
    }
  }
  await prisma.seat.createMany({ data: gaSeats });
  await prisma.airplane.update({
    where: { id: airplanes[0].id },
    data: { capacity: gaSeats.length },
  });
  console.log(`- PK-GFA (${airplanes[0].model}): ${gaSeats.length} kursi dibuat.`);

  // Konfigurasi kursi Lion Air (PK-LFA):
  // Baris 1-3: Business Class (A, B, C, D)
  // Baris 4-20: Economy Class (A, B, C, D, E, F)
  const jtSeats = [];
  for (let r = 1; r <= 20; r++) {
    const seatClass = r <= 3 ? SeatClass.business : SeatClass.economy;
    const cols = seatClass === SeatClass.business ? ["A", "B", "C", "D"] : ["A", "B", "C", "D", "E", "F"];
    for (const col of cols) {
      jtSeats.push({
        airplane_id: airplanes[1].id,
        seat_number: `${r}${col}`,
        class: seatClass,
      });
    }
  }
  await prisma.seat.createMany({ data: jtSeats });
  await prisma.airplane.update({
    where: { id: airplanes[1].id },
    data: { capacity: jtSeats.length },
  });
  console.log(`- PK-LFA (${airplanes[1].model}): ${jtSeats.length} kursi dibuat.`);

  // Konfigurasi kursi Citilink (PK-CFA):
  // Baris 1-20: Economy Class (A, B, C, D, E, F)
  const qgSeats = [];
  for (let r = 1; r <= 20; r++) {
    for (const col of ["A", "B", "C", "D", "E", "F"]) {
      qgSeats.push({
        airplane_id: airplanes[2].id,
        seat_number: `${r}${col}`,
        class: SeatClass.economy,
      });
    }
  }
  await prisma.seat.createMany({ data: qgSeats });
  await prisma.airplane.update({
    where: { id: airplanes[2].id },
    data: { capacity: qgSeats.length },
  });
  console.log(`- PK-CFA (${airplanes[2].model}): ${qgSeats.length} kursi dibuat.`);

  // 6. Buat Jadwal Penerbangan (Flights)
  // Hari ini
  const today = new Date();
  
  // Besok
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  // Lusa
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(today.getDate() + 2);

  const flightsData = [
    // Penerbangan Garuda (Premium)
    {
      airline_id: airlines[0].id,
      airplane_id: airplanes[0].id,
      departure_airport_id: airports[0].id, // CGK
      arrival_airport_id: airports[2].id,   // DPS
      flight_number: "GA-402",
      departure_time: new Date(tomorrow.setHours(8, 0, 0, 0)),
      arrival_time: new Date(tomorrow.setHours(10, 45, 0, 0)),
      price: 1850000.00,
      available_seats: gaSeats.length,
    },
    {
      airline_id: airlines[0].id,
      airplane_id: airplanes[0].id,
      departure_airport_id: airports[2].id, // DPS
      arrival_airport_id: airports[0].id,   // CGK
      flight_number: "GA-403",
      departure_time: new Date(tomorrow.setHours(12, 0, 0, 0)),
      arrival_time: new Date(tomorrow.setHours(14, 45, 0, 0)),
      price: 1850000.00,
      available_seats: gaSeats.length,
    },
    // Penerbangan Lion Air (Ekonomis)
    {
      airline_id: airlines[1].id,
      airplane_id: airplanes[1].id,
      departure_airport_id: airports[0].id, // CGK
      arrival_airport_id: airports[1].id,   // SUB
      flight_number: "JT-530",
      departure_time: new Date(tomorrow.setHours(15, 30, 0, 0)),
      arrival_time: new Date(tomorrow.setHours(17, 0, 0, 0)),
      price: 950000.00,
      available_seats: jtSeats.length,
    },
    {
      airline_id: airlines[1].id,
      airplane_id: airplanes[1].id,
      departure_airport_id: airports[1].id, // SUB
      arrival_airport_id: airports[0].id,   // CGK
      flight_number: "JT-531",
      departure_time: new Date(tomorrow.setHours(18, 0, 0, 0)),
      arrival_time: new Date(tomorrow.setHours(19, 30, 0, 0)),
      price: 950000.00,
      available_seats: jtSeats.length,
    },
    // Penerbangan Citilink
    {
      airline_id: airlines[2].id,
      airplane_id: airplanes[2].id,
      departure_airport_id: airports[0].id, // CGK
      arrival_airport_id: airports[4].id,   // YIA
      flight_number: "QG-132",
      departure_time: new Date(dayAfterTomorrow.setHours(9, 0, 0, 0)),
      arrival_time: new Date(dayAfterTomorrow.setHours(10, 15, 0, 0)),
      price: 820000.00,
      available_seats: qgSeats.length,
    },
    {
      airline_id: airlines[2].id,
      airplane_id: airplanes[2].id,
      departure_airport_id: airports[4].id, // YIA
      arrival_airport_id: airports[0].id,   // CGK
      flight_number: "QG-133",
      departure_time: new Date(dayAfterTomorrow.setHours(11, 0, 0, 0)),
      arrival_time: new Date(dayAfterTomorrow.setHours(12, 15, 0, 0)),
      price: 820000.00,
      available_seats: qgSeats.length,
    },
  ];

  for (const item of flightsData) {
    const flight = await prisma.flight.create({ data: item });
    console.log(`- Penerbangan ${flight.flight_number} (${flight.price} IDR) terdaftar.`);
  }

  console.log("Seeding data selesai dengan sukses!");
}

main()
  .catch((e) => {
    console.error("Terjadi error saat seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
