import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { roles: { has: "Commissioner" } },
    select: { id: true, email: true, roles: true },
  });

  for (const user of users) {
    const nextRoles = user.roles.map((role) => (role === "Commissioner" ? "OrgHead" : role));
    await prisma.user.update({
      where: { id: user.id },
      data: { roles: nextRoles },
    });
    console.log(`Updated ${user.email}: ${user.roles.join(", ")} -> ${nextRoles.join(", ")}`);
  }

  console.log(`Done. ${users.length} user(s) updated.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });