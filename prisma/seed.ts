import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const COURTS = [
  {
    slug: "basketball",
    name: "Basketball Court",
    sportType: "Basketball",
    zoneMeshName: "Zone_Basketball",
    isActive: true,
  },
  {
    slug: "futsal",
    name: "Futsal Court",
    sportType: "Futsal",
    zoneMeshName: "Zone_Futsal",
    isActive: true,
  },
  {
    slug: "volleyball",
    name: "Volleyball Court",
    sportType: "Volleyball",
    zoneMeshName: "Zone_Volleyball",
    isActive: true,
  },
  {
    slug: "badminton-a",
    name: "Badminton Court A",
    sportType: "Badminton",
    zoneMeshName: "Zone_Badminton_A",
    isActive: true,
  },
  {
    slug: "badminton-b",
    name: "Badminton Court B",
    sportType: "Badminton",
    zoneMeshName: "Zone_Badminton_B",
    isActive: true,
  },
];

async function main() {
  console.log("Seeding BINUS @Malang Multipurpose Hall courts...");
  for (const court of COURTS) {
    await prisma.court.upsert({
      where: { slug: court.slug },
      update: {
        name: court.name,
        sportType: court.sportType,
        zoneMeshName: court.zoneMeshName,
        isActive: court.isActive,
      },
      create: court,
    });
  }

  console.log("Seeding official BINUS @Malang Facility Administrator...");
  const adminPassword =
    process.env.ADMIN_DEFAULT_PASSWORD || "AdminBinusMalang2026!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { binusId: "ADMIN001" },
    update: {
      fullName: "BINUS @Malang Sports Admin",
      email: "admin.sport@binus.edu",
      role: UserRole.ADMIN,
    },
    create: {
      binusId: "ADMIN001",
      fullName: "BINUS @Malang Sports Admin",
      email: "admin.sport@binus.edu",
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  console.log("Seed complete: 5 courts + 1 official ADMIN001 account.");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
