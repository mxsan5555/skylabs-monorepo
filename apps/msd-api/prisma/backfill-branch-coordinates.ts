/**
 * ST-59 / PLANNING §4 Location (D40): one-off backfill for existing branches that have no
 * `latitude`/`longitude` at all (created before this column mattered, or without a
 * `mapLocationUrl`) — the Location radius search can only ever find a branch that has
 * coordinates. Geocodes each one's address fields via Google (needs `GOOGLE_MAPS_API_KEY`,
 * ST-52) and writes the result; branches Google can't place for are only reported, never
 * guessed at.
 *
 *   npm run msd-api:prisma:backfill-branch-coordinates
 *
 * Exit code 1 when any branch could not be placed, so a release check can gate on it.
 */
import { PrismaClient } from '../src/generated/prisma-client';
import { geocodeAddress } from '../src/providers/maps/googlePlaces.provider';

const prisma = new PrismaClient();

function addressLineFor(b: { address: string | null; addressLine2: string | null; city: string; state: string; pincode: string | null }): string {
  return [b.address, b.addressLine2, b.city, b.state, b.pincode, 'India'].filter((part): part is string => Boolean(part)).join(', ');
}

async function main() {
  const branches = await prisma.branch.findMany({
    where: { latitude: null },
    select: { id: true, name: true, address: true, addressLine2: true, city: true, state: true, pincode: true, vendor: { select: { businessName: true } } },
    orderBy: [{ vendorId: 'asc' }, { name: 'asc' }],
  });

  console.log(`Branches with no coordinates: ${branches.length}`);
  let placed = 0;
  const notPlaced: string[] = [];

  for (const b of branches) {
    const line = addressLineFor(b);
    let result: { latitude: number; longitude: number } | null = null;
    try {
      result = await geocodeAddress(line);
    } catch (err) {
      console.error(`[backfill-branch-coordinates] ${b.id}: ${err instanceof Error ? err.message : err}`);
    }
    if (result) {
      await prisma.branch.update({ where: { id: b.id }, data: { latitude: result.latitude, longitude: result.longitude } });
      placed += 1;
      console.log(`placed  | ${b.id} | ${b.vendor?.businessName ?? '-'} | ${b.name} | ${line} -> ${result.latitude},${result.longitude}`);
    } else {
      notPlaced.push(b.id);
      console.log(`no match | ${b.id} | ${b.vendor?.businessName ?? '-'} | ${b.name} | ${line}`);
    }
  }

  console.log(`Placed: ${placed}, could not place: ${notPlaced.length}`);
  process.exitCode = notPlaced.length > 0 ? 1 : 0;
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 2;
  })
  .finally(() => prisma.$disconnect());
