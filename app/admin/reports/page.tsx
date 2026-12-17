"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminNav from "@/app/components/AdminNav";

type SpotReport = {
  id: number;
  spot_id: number;
  user_id: string;
  reason: string;
  comment: string | null;
  created_at: string;
};

type Spot = {
  id: number;
  name: string;
  type: string;
  lat: number;
  lng: number;
  description?: string | null;
  source?: string | null;
  user_id?: string | null;
  community_owned?: boolean | null;
};

type Profile = {
  id: string;
  username: string | null;
};

export default function AdminReportsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [reports, setReports] = useState<SpotReport[]>([]);
  const [spotsMap, setSpotsMap] = useState<Record<number, Spot>>({});
  const [profilesMap, setProfilesMap] = useState<Record<string, string>>({});

  const [deletingSpotId, setDeletingSpotId] = useState<number | null>(null);
  const [ignoringReportId, setIgnoringReportId] = useState<number | null>(null);

  const [improvements, setImprovements] = useState<any[]>([]);
  const [loadingImprovements, setLoadingImprovements] = useState(false);

  const reloadAll = async () => {
    setLoadingImprovements(true);
    try {
      const response = await fetch("/api/admin/reports", { cache: "no-store" });
      if (response.status === 401) {
        setAuthorized(false);
        return;
      }
      if (!response.ok) throw new Error("Could not load reports.");
      const result = await response.json();
      setAuthorized(true);
      setReports((result.reports as SpotReport[]) || []);
      setImprovements(result.improvements || []);

      const nextSpotsMap: Record<number, Spot> = {};
      ((result.spots as Spot[]) || []).forEach((spot) => {
        nextSpotsMap[spot.id] = spot;
      });
      setSpotsMap(nextSpotsMap);

      const nextProfilesMap: Record<string, string> = {};
      ((result.profiles as Profile[]) || []).forEach((profile) => {
        nextProfilesMap[profile.id] = profile.username || "Unnamed user";
      });
      setProfilesMap(nextProfilesMap);
    } catch (error) {
      console.error("Admin reports error:", error);
      alert("Could not load reports.");
    } finally {
      setLoading(false);
      setLoadingImprovements(false);
    }
  };

  useEffect(() => {
    void reloadAll();
  }, []);

  const runAction = async (action: string, id: number) => {
    try {
      const response = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      });
      if (response.status === 401) setAuthorized(false);
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Could not complete admin operation.");
      }
      return true;
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not complete admin operation.");
      return false;
    }
  };

  const handleAcceptImprovement = async (item: any) => {
    if (!(await runAction("accept-improvement", item.id))) return;
    await reloadAll();
    alert(`Improvement accepted for spot ${item.spot_id}`);
  };

  const groupedReports = useMemo(() => {
    return reports.map((report) => ({
      report,
      spot: spotsMap[report.spot_id],
      reporterName: profilesMap[report.user_id] || "Unknown user",
    }));
  }, [reports, spotsMap, profilesMap]);

  const handleIgnoreReport = async (reportId: number) => {
    setIgnoringReportId(reportId);
    if (await runAction("ignore-report", reportId)) {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    }
    setIgnoringReportId(null);
  };

  const handleDeleteSpot = async (spotId: number) => {
    if (!window.confirm("Delete this spot? This cannot be undone.")) return;
    setDeletingSpotId(spotId);
    if (await runAction("delete-spot", spotId)) {
      await reloadAll();
    }
    setDeletingSpotId(null);
  };

  if (loading) {
    return (
      <div className="p-4 max-w-4xl mx-auto w-full">
        <div className="bg-white rounded-2xl shadow p-6 border border-gray-200 text-black">
          Loading admin reports...
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="p-4 max-w-3xl mx-auto w-full">
        <div className="bg-white rounded-2xl shadow p-6 border border-gray-200 text-black space-y-3">
          <h1 className="text-2xl font-bold">Access denied</h1>
          <p className="text-sm text-gray-600">
            This page is restricted to the admin account.
          </p>
          <button
            onClick={() => router.push("/")}
            className="bg-black text-white px-4 py-2 rounded-xl"
          >
            Back to map
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-5xl mx-auto w-full bg-gray-50 min-h-screen">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#7E9700]">
            DayPassGyms Admin
          </p>

          <h1 className="mt-2 text-3xl font-black text-black">
            Admin reports
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Review reported spots and submitted improvements.
          </p>
        </div>

        <AdminNav />
      </div>

      <div className="mb-4 flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => router.push("/")}
          className="bg-black text-white px-4 py-2 rounded-xl"
        >
          ← Back to map
        </button>

        <button
          onClick={reloadAll}
          className="bg-white text-black border border-gray-300 px-4 py-2 rounded-xl"
        >
          Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow p-5 border border-gray-200 mt-6">
        <h2 className="text-xl font-bold mb-4">Spot Improvements</h2>

        {loadingImprovements ? (
            <p className="text-gray-500">Loading improvements...</p>
        ) : improvements.length === 0 ? (
            <p className="text-gray-500">No improvements yet.</p>
        ) : (
            <div className="space-y-4">
            {improvements.map((item) => (
                <div
                key={item.id}
                className="border border-gray-200 rounded-xl p-4 bg-gray-50"
                >
                <div className="text-sm text-gray-500 mb-2">
                {item.spots?.name || `Spot ID: ${item.spot_id}`}
                {item.spots?.type ?  `• ${item.spots.type}` : ""}
                </div>

                {item.comment && (
                    <p className="text-sm text-black mb-3 whitespace-pre-line">
                    {item.comment}
                    </p>
                )}

                {item.photo_url && (
                    <img
                    src={item.photo_url}
                    alt="Improvement"
                    className="w-full max-w-sm rounded-xl border border-gray-200 mb-3"
                    />
                )}

                {item.spots?.lat && item.spots?.lng && (
                    <button
                    onClick={() =>
                        router.push(
                        `/?lat=${item.spots.lat}&lng=${item.spots.lng}&spotId=${item.spot_id}`
                        )
                    }
                    className="bg-white text-black border border-gray-300 px-3 py-2 rounded-xl text-sm mb-3"
                    >
                    View spot on map
                    </button>
                )}

                <div className="flex gap-2 mb-3">
                    <button
                        onClick={() => handleAcceptImprovement(item)}
                        className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm"
                    >
                        Accept
                    </button>

                    <button
                        onClick={async () => {
                        if (!(await runAction("reject-improvement", item.id))) return;

                        alert(`Improvement rejected for spot ${item.spot_id}`);
                        await reloadAll();
                        }}
                        className="bg-red-500 text-white px-3 py-2 rounded-lg text-sm"
                    >
                        Reject
                    </button>
                    </div>
    
                <div className="text-xs text-gray-500">
                    {new Date(item.created_at).toLocaleString("fr-FR")}
                </div>
                </div>
            ))}
            </div>
        )}
        </div>

      {groupedReports.length === 0 ? (
        <div className="bg-white rounded-2xl shadow p-6 border border-gray-200 text-black">
          No reports yet.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedReports.map(({ report, spot, reporterName }) => (
            <div
              key={report.id}
              className="bg-white rounded-2xl shadow p-5 border border-gray-200 text-black"
            >
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h2 className="text-lg font-semibold">
                      {spot?.name || `Spot #${report.spot_id}`}
                    </h2>
                    {spot?.type && (
                      <span className="text-xs bg-gray-100 px-2 py-1 rounded-full">
                        {spot.type}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-gray-600">
                    Reason:{" "}
                    <span className="font-medium text-gray-800">
                      {report.reason}
                    </span>
                  </p>

                  <p className="text-sm text-gray-600">
                    Reported by:{" "}
                    <span className="font-medium text-gray-800">
                      {reporterName}
                    </span>
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(report.created_at).toLocaleString("fr-FR")}
                  </p>
                </div>

                {spot && (
                  <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
                    <p>
                      <span className="font-medium">Spot ID:</span> {spot.id}
                    </p>
                    <p>
                      <span className="font-medium">Source:</span>{" "}
                        {spot.source === "user" || spot.community_owned
                        ? "Community"
                        : spot.source || "Unknown"}
                    </p>
                    <p>
                      <span className="font-medium">Coordinates:</span>{" "}
                      {spot.lat}, {spot.lng}
                    </p>
                    {spot.description && (
                      <p className="whitespace-pre-line">
                        <span className="font-medium">Description:</span>{" "}
                        {spot.description}
                      </p>
                    )}
                  </div>
                )}

                {report.comment && (
                  <div className="bg-yellow-50 rounded-xl p-4 text-sm whitespace-pre-line">
                    <span className="font-medium">Comment:</span>{" "}
                    {report.comment}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  {spot && (
                    <button
                      onClick={() => router.push(`/?lat=${spot.lat}&lng=${spot.lng}&spotId=${spot.id}`)}
                      className="bg-white text-black border border-gray-300 px-4 py-2 rounded-xl"
                    >
                      View spot on map
                    </button>
                  )}

                  <button
                    onClick={() => handleIgnoreReport(report.id)}
                    disabled={ignoringReportId === report.id}
                    className="bg-gray-200 text-gray-800 px-4 py-2 rounded-xl disabled:opacity-50"
                  >
                    {ignoringReportId === report.id ? "Ignoring..." : "Ignore"}
                  </button>

                  {spot && (
                    <button
                      onClick={() => handleDeleteSpot(spot.id)}
                      disabled={deletingSpotId === spot.id}
                      className="bg-red-500 text-white px-4 py-2 rounded-xl disabled:opacity-50"
                    >
                      {deletingSpotId === spot.id
                        ? "Deleting..."
                        : "Delete spot"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}