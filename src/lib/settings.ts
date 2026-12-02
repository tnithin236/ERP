import { prisma } from "./prisma";

export async function getCompanySettings() {
  return prisma.companySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      companyName: "NexaERP Operations Pvt Ltd",
      gstin: "29AAACN1234A1Z5",
      address: "Electronic City, Bengaluru",
      state: "Karnataka",
      email: "billing@nexaerp.local",
      phone: "+91-80-4000-1000",
      defaultGstRate: 18,
    },
  });
}
