import { DashboardView } from "@/components/views/DashboardView";
import { DEFAULT_PAGE_SIZE } from "@/constants/application";
import { getDashboardStats, listApplications } from "@/lib/applications-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [listResult, stats] = await Promise.all([
    listApplications({
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      sortBy: "totalScore",
      sortDir: "desc",
    }),
    getDashboardStats(),
  ]);

  return (
    <DashboardView
      initialItems={listResult.items}
      initialPagination={listResult.pagination}
      initialStats={stats}
    />
  );
}
