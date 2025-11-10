import React, { useState, useEffect, useRef } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Import components
import KpiSection from "./Components/KpiSection/KpiSection";
import FilterBar from "./Components/Header/FilterBar";
import DealerSummaryTable from "./Components/DealerSummaryTable/DealerSummaryTable";
import CallLogsTable from "./Components/CallLogsTable/CallLogsTable";

const Dashboard = () => {
  // State declarations
  const [selectedFilter, setSelectedFilter] = useState("DAY");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [invalidDateRange, setInvalidDateRange] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dealerSearch, setDealerSearch] = useState("");
  const [selectedDealers, setSelectedDealers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshingSA, setRefreshingSA] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const [showQuickActionBtn, setShowQuickActionBtn] = useState(true);
  const [lastScrollTop, setLastScrollTop] = useState(0);
  const [isVerticalScroll, setIsVerticalScroll] = useState(true);
  const [expandedSummaryRow, setExpandedSummaryRow] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [sortColumn, setSortColumn] = useState("saLeads");
  const [sortDirection, setSortDirection] = useState("desc");
  const [table1Length, setTable1Length] = useState(10);
  const [table2Length, setTable2Length] = useState(10);
  const [dealerSummaryCallsViewType, setDealerSummaryCallsViewType] =
    useState("table");
  const [dealerSummaryCallsDataType, setDealerSummaryCallsDataType] =
    useState("enquiries");

  // Data state
  const [kpiData, setKpiData] = useState({
    dealers: 0,
    activeNetwork: 0,
    users: 0,
    activeUsers: 0,
    leads: 0,
    calls: 0,
    totalFollowUps: 0,
    uniqueTestDrives: 0,
    completedTestDrives: 0,
  });

  const [dealers, setDealers] = useState([]);
  const [filteredDealers, setFilteredDealers] = useState([]);
  const [dealerUsers, setDealerUsers] = useState({});
  const [userCallLogs, setUserCallLogs] = useState({});
  const [loadingUsers, setLoadingUsers] = useState({});

  const headerRef = useRef(null);
  const originalHeaderOffsetTop = useRef(0);
  const isInitialMount = useRef(true);
  const isAutoUpdate = useRef(false);
  const hasInitialized = useRef(false); // NEW: Track if initial load is done

  // API Functions
  const mapFilterToApi = (filter) => {
    const filterMap = {
      DAY: "DAY",
      YESTERDAY: "YESTERDAY",
      WEEK: "WEEK",
      LAST_WEEK: "LAST_WEEK",
      MTD: "MTD",
      LAST_MONTH: "LAST_MONTH",
      QTD: "QTD",
      LAST_QUARTER: "LAST_QUARTER",
      SIX_MONTH: "SIX_MONTH",
      YTD: "YTD",
      LIFETIME: "LIFETIME",
      CUSTOM: "CUSTOM",
    };
    return filterMap[filter] || "DAY";
  };

  // COMPLETE API IMPLEMENTATION
  const fetchSuperAdminDashboard = async (type) => {
    setIsLoading(true);

    let url = "";
    const isCustomMode =
      selectedFilter === "CUSTOM" && customStartDate && customEndDate;
    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("No authentication token found");
      setIsLoading(false);
      return;
    }

    try {
      // Check if all dealers are selected or none selected - fetch all data
      const allDealersSelected =
        selectedDealers.length === 0 ||
        selectedDealers.length === dealers.length;

      if (allDealersSelected) {
        // Fetch all dealers (no filtering)
        url = isCustomMode
          ? `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?start_date=${customStartDate}&end_date=${customEndDate}`
          : `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?type=${type}`;
      } else if (selectedDealers.length === 1) {
        // Fetch single dealer
        url = isCustomMode
          ? `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${selectedDealers[0].dealerId}&start_date=${customStartDate}&end_date=${customEndDate}`
          : `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${selectedDealers[0].dealerId}&type=${type}`;
      } else {
        // Fetch multiple specific dealers
        const dealerIds = selectedDealers.map((d) => d.dealerId).join(",");
        url = isCustomMode
          ? `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealerIds=${dealerIds}&start_date=${customStartDate}&end_date=${customEndDate}`
          : `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealerIds=${dealerIds}&type=${type}`;
      }

      console.log("API URL:", url);

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const res = await response.json();
      console.log("API Response:", res);

      if (res?.status === 200 && res.data) {
        const newDealerData = res.data.dealerData ?? [];

        // Update dealers with call logs
        const updatedDealers = newDealerData.map((d) => ({
          ...d,
          callLogs: d.callLogs || {
            totalCalls: 0,
            outgoing: 0,
            incoming: 0,
            connected: 0,
            declined: 0,
            durationSec: 0,
          },
        }));

        // Sort dealers by saLeads
        updatedDealers.sort((a, b) => (b.saLeads ?? 0) - (a.saLeads ?? 0));

        setDealers(updatedDealers);
        setFilteredDealers(updatedDealers);

        // Update KPI data
        const updatedKpi = {
          dealers: res.data.dealers ?? 0,
          activeNetwork: res.data.activeNetwork ?? 0,
          users: res.data.users ?? 0,
          activeUsers: res.data.activeUsers ?? 0,
          leads: res.data.leads ?? 0,
          calls: res.data.calls ?? 0,
          totalFollowUps: res.data.totalFollowUps ?? 0,
          uniqueTestDrives: res.data.uniqueTestDrives ?? 0,
          completedTestDrives: res.data.completedTestDrives ?? 0,
        };

        setKpiData(updatedKpi);
        localStorage.setItem("kpiData", JSON.stringify(updatedKpi));
      } else {
        toast.error(res?.message || "Failed to fetch dashboard data");
      }
    } catch (error) {
      console.error("API failed:", error);
      toast.error("Failed to fetch dashboard data: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter dealers based on search
  useEffect(() => {
    if (!dealerSearch.trim()) {
      setFilteredDealers(dealers);
    } else {
      const search = dealerSearch.toLowerCase();
      setFilteredDealers(
        dealers.filter((d) => d.dealerName?.toLowerCase().includes(search))
      );
    }
  }, [dealerSearch, dealers]);

  // Auto-update selectedDealers when dealers data changes
  useEffect(() => {
    console.log("Dealers changed! New count:", dealers.length);

    if (dealers.length > 0) {
      // Set flag to indicate this is an automatic update
      isAutoUpdate.current = true;

      if (selectedDealers.length === 0) {
        // Initial load - select all dealers
        console.log("Initial load - selecting all dealers");
        setSelectedDealers([...dealers]);
      } else {
        // Check if all dealers were selected
        const wereAllSelected = selectedDealers.length === dealers.length;

        if (wereAllSelected) {
          // If all were selected, update with new dealer data
          console.log("All dealers were selected - updating with new data");
          setSelectedDealers([...dealers]);
        } else {
          // Update only the selected dealers with fresh data
          const selectedIds = new Set(selectedDealers.map((d) => d.dealerId));
          const updatedSelection = dealers.filter((d) =>
            selectedIds.has(d.dealerId)
          );
          console.log("Updating selected dealers with fresh data");
          setSelectedDealers(updatedSelection);
        }
      }
    }
  }, [dealers]);

  // Initialize - Load saved filter and fetch initial data
  // Initialize - Load saved filter and fetch initial data
  useEffect(() => {
    const savedFilter = localStorage.getItem("selectedFilter");

    // Load saved KPI data
    const savedData = localStorage.getItem("kpiData");
    if (savedData) {
      setKpiData(JSON.parse(savedData));
    }

    if (headerRef.current) {
      originalHeaderOffsetTop.current = headerRef.current.offsetTop;
    }

    // ✅ Always fetch data for saved filter (not just set it)
    const filterToUse =
      savedFilter && savedFilter !== "CUSTOM" ? savedFilter : "DAY";
    console.log("Initial load - fetching data for:", filterToUse);

    setSelectedFilter(filterToUse);
    const apiFilter = mapFilterToApi(filterToUse);
    fetchSuperAdminDashboard(apiFilter);

    hasInitialized.current = true;
  }, []);

  // Watch for filter changes only
  useEffect(() => {
    // Skip on initial mount (handled by initialization useEffect)
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Don't fetch for CUSTOM filter (wait for user to click Apply)
    if (selectedFilter === "CUSTOM") {
      return;
    }

    console.log("Filter changed - fetching data for:", selectedFilter);
    // Fetch new data when filter changes
    const apiFilter = mapFilterToApi(selectedFilter);
    fetchSuperAdminDashboard(apiFilter);
  }, [selectedFilter]);

  // Watch for MANUAL dealer selection changes only
  useEffect(() => {
    // Skip if this is an automatic update from dealers changing
    if (isAutoUpdate.current) {
      isAutoUpdate.current = false;
      console.log("Skipping fetch - automatic update");
      return;
    }

    // Skip on initial mount and if no dealers selected
    if (isInitialMount.current || selectedDealers.length === 0) {
      return;
    }

    // Don't fetch for CUSTOM filter
    if (selectedFilter === "CUSTOM") {
      return;
    }

    // Only fetch if not all dealers are selected (manual selection)
    if (selectedDealers.length !== dealers.length && dealers.length > 0) {
      console.log("Manual dealer selection - fetching data");
      const apiFilter = mapFilterToApi(selectedFilter);
      fetchSuperAdminDashboard(apiFilter);
    }
  }, [selectedDealers]);

  // Scroll handler
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      setShowQuickActionBtn(scrollY < lastScrollTop);
      setLastScrollTop(scrollY <= 0 ? 0 : scrollY);
      setIsSticky(scrollY >= originalHeaderOffsetTop.current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollTop]);

  // COMPLETE toggleSummaryRow implementation
  const toggleSummaryRow = async (event, dealer) => {
    event.stopPropagation();
    const id = dealer.dealerId;

    if (expandedSummaryRow === id) {
      setExpandedSummaryRow(null);
      return;
    }

    setExpandedSummaryRow(id);
    if (dealerUsers[id]?.length) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    setLoadingUsers((prev) => ({ ...prev, [id]: true }));

    try {
      let url = "";
      if (selectedFilter === "CUSTOM" && customStartDate && customEndDate) {
        url = `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${id}&start_date=${customStartDate}&end_date=${customEndDate}`;
      } else {
        url = `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${id}&type=${selectedFilter}`;
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const res = await response.json();

      const dealerData = Array.isArray(res?.data?.dealerData)
        ? res.data.dealerData.find((d) => d.dealerId === id)
        : res?.data?.dealerData;

      if (dealerData) {
        setDealerUsers((prev) => ({
          ...prev,
          [id]: dealerData.users || [],
        }));

        const userLogs =
          dealerData.users?.map((user) => {
            const durationSec = Number(user.calls?.durationSec ?? 0);
            return {
              userId: user.user_id,
              name: user.user,
              role: user.user_role,
              active: user.active,
              calls: {
                total: Number(user.calls?.totalCalls ?? 0),
                outgoing: Number(user.calls?.outgoing ?? 0),
                incoming: Number(user.calls?.incoming ?? 0),
                connected: Number(user.calls?.connected ?? 0),
                declined: Number(user.calls?.declined ?? 0),
                duration: formatDuration(durationSec),
                durationSec,
                avgConnected: user.calls?.avgConnected ?? 0, // ADD THIS
                callsAbove1Min: user.calls?.callsAbove1Min ?? 0, // ADD THIS
              },
            };
          }) || [];

        setUserCallLogs((prev) => ({
          ...prev,
          [id]: userLogs,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch dealer users:", error);
      toast.error("Failed to fetch user details");
    } finally {
      setLoadingUsers((prev) => ({ ...prev, [id]: false }));
    }
  };

  // COMPLETE toggleCallLogsRow implementation
  const toggleCallLogsRow = async (event, dealer) => {
    event.stopPropagation();
    const id = dealer.dealerId;

    if (expandedRow === id) {
      setExpandedRow(null);
      return;
    }

    setExpandedRow(id);
    await fetchDealerUsers(dealer);
  };

  const fetchDealerUsers = async (dealer) => {
    const id = dealer.dealerId;
    const token = localStorage.getItem("token");
    if (!token) return;

    setLoadingUsers((prev) => ({ ...prev, [id]: true }));

    try {
      let url = "";
      if (selectedFilter === "CUSTOM" && customStartDate && customEndDate) {
        url = `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${id}&start_date=${customStartDate}&end_date=${customEndDate}`;
      } else {
        url = `https://api.smartassistapp.in/api/superAdmin/dashboard/NoSM?dealer_id=${id}&type=${selectedFilter}`;
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const res = await response.json();

      const dealerData = Array.isArray(res?.data?.dealerData)
        ? res.data.dealerData.find((d) => d.dealerId === id)
        : res?.data?.dealerData;

      if (dealerData) {
        const userLogs =
          dealerData.users?.map((user) => {
            const calls = getUserCalls(user);
            const durationSec = Number(
              calls?.durationSec ?? calls?.duration ?? 0
            );

            return {
              userId: user.user_id,
              name: user.user,
              calls: {
                total: Number(user.calls?.totalCalls ?? 0),
                outgoing: Number(user.calls?.outgoing ?? 0),
                incoming: Number(user.calls?.incoming ?? 0),
                connected: Number(user.calls?.connected ?? 0),
                declined: Number(user.calls?.declined ?? 0),
                duration: formatDuration(durationSec),
                durationSec,
                avgConnected: user.calls?.avgConnected ?? 0, // ADD THIS
                callsAbove1Min: user.calls?.callsAbove1Min ?? 0, // ADD THIS
              },
            };
          }) || [];

        setUserCallLogs((prev) => ({
          ...prev,
          [id]: userLogs,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch dealer users:", error);
      toast.error("Failed to fetch user call logs");
    } finally {
      setLoadingUsers((prev) => ({ ...prev, [id]: false }));
    }
  };

  // Event Handlers
  const handleFilterChange = (filter) => {
    setExpandedSummaryRow(null);
    setExpandedRow(null);
    setSelectedFilter(filter);
    localStorage.setItem("selectedFilter", filter);
  };

  const validateCustomDates = () => {
    if (customStartDate && customEndDate) {
      setInvalidDateRange(new Date(customStartDate) > new Date(customEndDate));
    } else {
      setInvalidDateRange(false);
    }
  };

  const applyCustomDate = () => {
    if (!customStartDate || !customEndDate) {
      toast.warning("Please select both start and end dates");
      return;
    }

    if (new Date(customEndDate) < new Date(customStartDate)) {
      toast.error("End date cannot be earlier than start date");
      return;
    }

    setIsLoading(true);
    setSelectedFilter("CUSTOM");
    localStorage.setItem("selectedFilter", "CUSTOM");
    fetchSuperAdminDashboard("CUSTOM");
  };

  const resetCustomDate = () => {
    setCustomStartDate("");
    setCustomEndDate("");
    setSelectedFilter("DAY");
    setInvalidDateRange(false);
  };

  const refreshSuperAdminDealers = () => {
    setRefreshingSA(true);
    const expandedSummary = expandedSummaryRow;
    const expandedCallLogs = expandedRow;

    setExpandedSummaryRow(null);
    setExpandedRow(null);

    console.log("Refreshing with filter:", selectedFilter);
    const apiFilter = mapFilterToApi(selectedFilter);
    fetchSuperAdminDashboard(apiFilter);

    setTimeout(() => {
      setExpandedSummaryRow(expandedSummary);
      setExpandedRow(expandedCallLogs);
      setRefreshingSA(false);
    }, 1500);
  };

  const toggleDealerSelection = (dealer) => {
    const isSelected = selectedDealers.some(
      (d) => d.dealerId === dealer.dealerId
    );
    let newSelectedDealers;

    if (isSelected) {
      newSelectedDealers = selectedDealers.filter(
        (d) => d.dealerId !== dealer.dealerId
      );
    } else {
      newSelectedDealers = [...selectedDealers, dealer];
    }

    setSelectedDealers(newSelectedDealers);
  };

  const toggleSelectAll = () => {
    if (areAllSelected()) {
      setSelectedDealers([]);
    } else {
      setSelectedDealers([...filteredDealers]);
    }
  };

  const clearSelection = () => {
    setSelectedDealers([]);
  };

  const isDealerSelected = (dealer) => {
    return selectedDealers.some((d) => d.dealerId === dealer.dealerId);
  };

  const areAllSelected = () => {
    if (filteredDealers.length === 0) return false;
    return filteredDealers.every((fd) =>
      selectedDealers.some((sd) => sd.dealerId === fd.dealerId)
    );
  };

  const getFilterLabel = (filter) => {
    const labels = {
      DAY: "Today",
      YESTERDAY: "Yesterday",
      WEEK: "This Week",
      LAST_WEEK: "Last Week",
      MTD: "This Month",
      LAST_MONTH: "Last Month",
      QTD: "This Quarter",
      LAST_QUARTER: "Last Quarter",
      SIX_MONTH: "Last 6 Months",
      YTD: "This Year",
      LIFETIME: "Lifetime",
    };
    return labels[filter] || filter;
  };

  // Table Methods
  const sortData = (column) => {
    if (sortColumn === column) {
      setSortDirection(
        sortDirection === "asc"
          ? "desc"
          : sortDirection === "desc"
          ? "default"
          : "asc"
      );
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const getDealerCalls = (dealer) => {
    let calls = {};

    if (dealerSummaryCallsDataType === "enquiries") {
      calls = dealer.enquiriesCalls || {};
    } else if (dealerSummaryCallsDataType === "coldcalls") {
      calls = dealer.coldCalls || {};
    } else {
      calls = dealer.callLogs || {};
    }

    const durationSec = calls.durationSec ?? calls.duration ?? 0;
    return {
      ...calls,
      duration: formatDuration(Number(durationSec)),
    };
  };

  const getUserCalls = (user) => {
    if (dealerSummaryCallsDataType === "enquiries") {
      return user.enquiriesCalls ?? user.calls ?? {};
    } else if (dealerSummaryCallsDataType === "coldcalls") {
      return user.coldCalls ?? user.calls ?? {};
    } else {
      return user.calls ?? {};
    }
  };

  const getSortedUsers = (dealerId) => {
    const users = dealerUsers[dealerId] ?? [];
    return [...users].sort((a, b) => {
      const saA = a.leads?.sa ?? 0;
      const saB = b.leads?.sa ?? 0;

      if (saB !== saA) return saB - saA;
      if (a.active && !b.active) return -1;
      if (!a.active && b.active) return 1;

      return a.user.toLowerCase().localeCompare(b.user.toLowerCase());
    });
  };

  const getSortedCallLogs = (dealerId) => {
    const users = userCallLogs[dealerId] ?? [];
    return [...users].sort(
      (a, b) => (b.calls.total ?? 0) - (a.calls.total ?? 0)
    );
  };

  const formatDuration = (sec) => {
    const h = Math.floor(sec / 3600)
      .toString()
      .padStart(2, "0");
    const m = Math.floor((sec % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  // Get sorted dealers for summary table
  const getSortedDealersForSummary = () => {
    const list =
      selectedDealers.length > 0 ? [...selectedDealers] : [...dealers];

    if (!sortColumn || sortDirection === "default") return list;

    return [...list].sort((a, b) => {
      const valA = a[sortColumn] ?? 0;
      const valB = b[sortColumn] ?? 0;
      return sortDirection === "asc" ? valA - valB : valB - valA;
    });
  };

  // Get sorted dealers for call logs table
  const getSortedDealersForCallLogs = () => {
    const list = selectedDealers.length > 0 ? selectedDealers : dealers;
    return [...list].sort((a, b) => {
      const totalA = getDealerCalls(a)?.totalCalls ?? 0;
      const totalB = getDealerCalls(b)?.totalCalls ?? 0;
      return totalB - totalA;
    });
  };

  return (
    <div className="dashboard-container w-full min-h-screen bg-gray-50">
      <ToastContainer position="top-right" autoClose={3000} />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="loader-overlay fixed inset-0 bg-white bg-opacity-70 flex items-center justify-center z-50">
          <div className="spinner w-10 h-10 border-4 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
        </div>
      )}

      {/* Header */}
      <FilterBar
        selectedFilter={selectedFilter}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        invalidDateRange={invalidDateRange}
        dealerSearch={dealerSearch}
        selectedDealers={selectedDealers}
        isSticky={isSticky}
        headerRef={headerRef}
        getFilterLabel={getFilterLabel}
        onFilterChange={handleFilterChange}
        onCustomStartDateChange={setCustomStartDate}
        onCustomEndDateChange={setCustomEndDate}
        onDealerSearchChange={setDealerSearch}
        onValidateCustomDates={validateCustomDates}
        onApplyCustomDate={applyCustomDate}
        onResetCustomDate={resetCustomDate}
        onRefresh={refreshSuperAdminDealers}
        refreshingSA={refreshingSA}
        dealers={dealers}
        filteredDealers={filteredDealers}
        isDealerSelected={isDealerSelected}
        areAllSelected={areAllSelected}
        onToggleDealerSelection={toggleDealerSelection}
        onToggleSelectAll={toggleSelectAll}
        onClearSelection={clearSelection}
      />

      {/* Main Content - Full Width */}
      <div className="content-section active py-0 px-4 lg:px-6 w-full">
        <main className="main-content w-full">
          {/* KPI Section */}
          <div className="w-full">
            <KpiSection kpiData={kpiData} />
          </div>

          {/* Tables - Full Width */}
          <div className="w-full">
            <DealerSummaryTable
              dealers={getSortedDealersForSummary()}
              selectedDealers={selectedDealers}
              tableLength={table1Length}
              setTableLength={setTable1Length}
              expandedSummaryRow={expandedSummaryRow}
              dealerUsers={dealerUsers}
              loadingUsers={loadingUsers}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              onToggleSummaryRow={toggleSummaryRow}
              onSortData={sortData}
              onGetSortedUsers={getSortedUsers}
            />

            <CallLogsTable
              dealers={getSortedDealersForCallLogs()}
              selectedDealers={selectedDealers}
              tableLength={table2Length}
              setTableLength={setTable2Length}
              expandedRow={expandedRow}
              userCallLogs={userCallLogs}
              loadingUsers={loadingUsers}
              dealerSummaryCallsViewType={dealerSummaryCallsViewType}
              dealerSummaryCallsDataType={dealerSummaryCallsDataType}
              onToggleCallLogsRow={toggleCallLogsRow}
              onSetDealerSummaryCallsViewType={setDealerSummaryCallsViewType}
              onSetDealerSummaryCallsDataType={setDealerSummaryCallsDataType}
              onGetDealerCalls={getDealerCalls}
              onGetSortedCallLogs={getSortedCallLogs}
              onFormatDuration={formatDuration}
            />
          </div>
        </main>
      </div>

      {/* Click outside handler for dropdown */}
      {dropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setDropdownOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default Dashboard;
