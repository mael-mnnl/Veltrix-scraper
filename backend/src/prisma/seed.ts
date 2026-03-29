import { PrismaClient, Role, RateType, CampaignStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@veltrix.com" },
    update: {},
    create: {
      email: "admin@veltrix.com",
      password: adminPassword,
      displayName: "Veltrix Admin",
      role: Role.ADMIN,
    },
  });
  console.log(`✅ Admin created: ${admin.email}`);

  // Create sample promoters
  const promoterPassword = await bcrypt.hash("promo123", 12);
  const promoter1 = await prisma.user.upsert({
    where: { email: "sarah@promo.com" },
    update: {},
    create: {
      email: "sarah@promo.com",
      password: promoterPassword,
      displayName: "Sarah Edits",
      role: Role.PROMOTER,
      paymentInfo: "sarah@paypal.com",
    },
  });

  const promoter2 = await prisma.user.upsert({
    where: { email: "mike@promo.com" },
    update: {},
    create: {
      email: "mike@promo.com",
      password: promoterPassword,
      displayName: "Mike Visuals",
      role: Role.PROMOTER,
      paymentInfo: "mike@paypal.com",
    },
  });
  console.log(`✅ Promoters created: ${promoter1.email}, ${promoter2.email}`);

  // Create a sample campaign
  const campaign = await prisma.campaign.upsert({
    where: { id: "sample-campaign-1" },
    update: {},
    create: {
      id: "sample-campaign-1",
      name: "Summer Vibes Launch",
      artistName: "DJ Veltrix",
      trackName: "Midnight Heat",
      status: CampaignStatus.ACTIVE,
      budget: 5000,
      startDate: new Date("2025-06-01"),
      endDate: new Date("2025-08-31"),
    },
  });
  console.log(`✅ Campaign created: ${campaign.name}`);

  // Assign promoters to campaign
  await prisma.campaignMember.upsert({
    where: { campaignId_userId: { campaignId: campaign.id, userId: promoter1.id } },
    update: {},
    create: {
      campaignId: campaign.id,
      userId: promoter1.id,
      rateType: RateType.CPM,
      rateAmount: 2.5, // $2.50 per 1000 views
    },
  });

  await prisma.campaignMember.upsert({
    where: { campaignId_userId: { campaignId: campaign.id, userId: promoter2.id } },
    update: {},
    create: {
      campaignId: campaign.id,
      userId: promoter2.id,
      rateType: RateType.PER_VIDEO,
      rateAmount: 50, // $50 per video
    },
  });
  console.log("✅ Campaign members assigned with rates");

  console.log("\n🎉 Seed complete!");
  console.log("Admin login: admin@veltrix.com / admin123");
  console.log("Promoter login: sarah@promo.com / promo123");
  console.log("Promoter login: mike@promo.com / promo123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
