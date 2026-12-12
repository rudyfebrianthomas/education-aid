import { DashboardClient } from "@/components/DashboardClient";
import { getDashboardStats, listApplications } from "@/lib/applications-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [listResult, stats] = await Promise.all([
    listApplications({
      page: 1,
      pageSize: 20,
      sortBy: "totalScore",
      sortDir: "desc",
    }),
    getDashboardStats(),
  ]);

  return (
    <DashboardClient
      initialItems={listResult.items}
      initialPagination={listResult.pagination}
      initialStats={stats}
    />
  );
}
