import { PrismaClient, BedStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function verify() {
  console.log("🔍 Running StayNest Database Verification Checks...\n");

  try {
    // 1. Check Property
    const propertyCount = await prisma.property.count();
    console.log(`[1/8] Properties Count: ${propertyCount} (Expected: 1)`);
    if (propertyCount !== 1) throw new Error("Property count mismatch");

    // 2. Check Floors
    const floorCount = await prisma.floor.count();
    console.log(`[2/8] Floors Count: ${floorCount} (Expected: 4)`);
    if (floorCount !== 4) throw new Error("Floor count mismatch");

    // 3. Check Room Types
    const roomTypes = await prisma.roomType.findMany();
    console.log(`[3/8] Room Types Count: ${roomTypes.length} (Expected: 2)`);
    for (const rt of roomTypes) {
      console.log(`      - ${rt.name}: Sharing=${rt.sharingType}, Rent=₹${rt.defaultMonthlyRent}`);
    }

    // 4. Check Rooms
    const roomCount = await prisma.room.count();
    const fourSharingRooms = await prisma.room.count({ where: { capacity: 4 } });
    const threeSharingRooms = await prisma.room.count({ where: { capacity: 3 } });
    console.log(`[4/8] Rooms Count: ${roomCount} (Expected: 36)`);
    console.log(`      - Four-Sharing Rooms (Rooms 1-5): ${fourSharingRooms} (Expected: 20)`);
    console.log(`      - Three-Sharing Rooms (Rooms 6-9): ${threeSharingRooms} (Expected: 16)`);
    if (roomCount !== 36 || fourSharingRooms !== 20 || threeSharingRooms !== 16) {
      throw new Error("Room breakdown mismatch");
    }

    // 5. Check Beds
    const bedCount = await prisma.bed.count();
    console.log(`[5/8] Total Beds Count: ${bedCount} (Expected: 128)`);
    if (bedCount !== 128) throw new Error("Bed count mismatch");

    // 6. Check Bed Availability
    const availableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });
    console.log(`[6/8] Available Beds: ${availableBeds} / 128 (Expected: 128 initially)`);
    if (availableBeds !== 128) throw new Error("Not all beds are initialized to AVAILABLE");

    // 7. Verify Zero Mock Data
    const memberCount = await prisma.member.count();
    const assignmentCount = await prisma.bedAssignment.count();
    const rentRecordCount = await prisma.rentRecord.count();
    const paymentCount = await prisma.payment.count();
    const complaintCount = await prisma.complaint.count();

    console.log(`[7/8] Zero Mock Data Verification:`);
    console.log(`      - Members: ${memberCount} (Expected: 0)`);
    console.log(`      - Active/Past Assignments: ${assignmentCount} (Expected: 0)`);
    console.log(`      - Rent Records: ${rentRecordCount} (Expected: 0)`);
    console.log(`      - Payments: ${paymentCount} (Expected: 0)`);
    console.log(`      - Complaints: ${complaintCount} (Expected: 0)`);

    if (memberCount !== 0 || assignmentCount !== 0 || rentRecordCount !== 0 || paymentCount !== 0 || complaintCount !== 0) {
      throw new Error("Mock data detected! Production policy violated.");
    }

    // 8. Admin User
    const userCount = await prisma.user.count();
    console.log(`[8/8] Administrative Users: ${userCount} (Expected: 1 initial owner)`);

    console.log("\n🎉 ALL DATABASE VERIFICATION CHECKS PASSED PERFECTLY!");
  } catch (error) {
    console.error("\n❌ Verification Failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
