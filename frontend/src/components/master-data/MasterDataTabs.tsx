import {
  Briefcase,
  CheckSquare,
  FolderTree,
  Kanban,
  Scale,
  Shield,
  Tag,
  Target,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MASTER_TABS, type MasterTabId } from "./masterDataTypes";

interface MasterDataTabsProps {
  activeTab: MasterTabId;
  onSelectTab: (tabId: MasterTabId) => void;
}

const TAB_ICONS: Record<MasterTabId, typeof Users> = {
  users: Users,
  departments: Briefcase,
  roles: Shield,
  kpis: Target,
  boards: Kanban,
  tasks: CheckSquare,
  "kategori-program-kerja": FolderTree,
  "task-weights": Scale,
  labels: Tag,
};

export function MasterDataTabs({
  activeTab,
  onSelectTab,
}: MasterDataTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Kategori Master Data"
      className="flex gap-2 overflow-x-auto border-b border-borderBase pb-3"
    >
      {MASTER_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab.id];
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectTab(tab.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-textSecondary hover:bg-bgGlass hover:text-textPrimary",
            )}
          >
            <Icon size={15} />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
