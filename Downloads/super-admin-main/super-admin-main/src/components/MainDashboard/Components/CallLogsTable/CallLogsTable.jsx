import React from "react";
import { useState } from "react";
import BarChart from "./BarChart";
import UserCallLogsSubTable from "./UserCallLogsSubTable";
import html2canvas from "html2canvas"; // ✅ Make sure this is imported at the top

const DealerSummaryTable = ({
  dealers,
  selectedDealers,
  tableLength,
  setTableLength,
  expandedRow,
  userCallLogs,
  loadingUsers,
  dealerSummaryCallsViewType,
  dealerSummaryCallsDataType,
  onToggleCallLogsRow,
  onSetDealerSummaryCallsViewType,
  onSetDealerSummaryCallsDataType,
  onGetDealerCalls,
  onGetSortedCallLogs,
}) => {
  const [exportingImage, setExportingImage] = useState(false);

  const getChartData = () => {
    const list = selectedDealers.length > 0 ? selectedDealers : dealers;
    const sortedDealers = [...list].sort((a, b) => {
      const totalA = onGetDealerCalls(a)?.totalCalls ?? 0;
      const totalB = onGetDealerCalls(b)?.totalCalls ?? 0;
      return totalB - totalA;
    });

    return sortedDealers.map((dealer) => {
      const dealerCalls = onGetDealerCalls(dealer);
      return {
        id: dealer.dealerId,
        dealerName: dealer.dealerName,
        total: dealerCalls?.totalCalls || 0,
        outgoing: dealerCalls?.outgoing || 0,
        incoming: dealerCalls?.incoming || 0,
        connected: dealerCalls?.connectedCalls || 0,
        declined: dealerCalls?.declined || 0,
      };
    });
  };

  const getSortedDealersForCallLogs = () => {
    const list = selectedDealers.length > 0 ? selectedDealers : dealers;
    return [...list].sort((a, b) => {
      const totalA = onGetDealerCalls(a)?.totalCalls ?? 0;
      const totalB = onGetDealerCalls(b)?.totalCalls ?? 0;
      return totalB - totalA;
    });
  };
  // 📸 Export Table as PNG
  // 📸 Export Table as PNG (universal color-safe version)
  // ✅ Full table PNG export (handles scroll & captures all dealers)
  // ✅ Full Calls Table PNG Export (captures all rows + header)
  const exportDealerCallsImagePNG = () => {
    setExportingImage(true);

    setTimeout(() => {
      const tableElement = document.querySelector(".calls-table");
      if (!tableElement) {
        console.warn("⚠️ Calls table not found!");
        setExportingImage(false);
        return;
      }

      // temporarily show everything (remove scroll limits)
      const tableScroll = tableElement.closest(".table-scroll");
      const originalHeight = tableScroll?.style.height;
      const originalOverflow = tableScroll?.style.overflow;

      if (tableScroll) {
        tableScroll.style.height = `${tableElement.scrollHeight + 50}px`;
        tableScroll.style.overflow = "visible";
      }

      tableElement.style.background = "#fff";
      tableElement.style.opacity = "1";

      // allow UI to render fully
      setTimeout(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            html2canvas(tableElement, {
              scale: 2,
              backgroundColor: "#ffffff",
              useCORS: true,
              logging: false,
              windowWidth: document.body.scrollWidth,
            })
              .then((canvas) => {
                const link = document.createElement("a");
                link.href = canvas.toDataURL("image/png");
                link.download = `Dealer-Calls-Summary-${
                  new Date().toISOString().split("T")[0]
                }.png`;
                link.click();

                // restore styles
                if (tableScroll) {
                  tableScroll.style.height = originalHeight;
                  tableScroll.style.overflow = originalOverflow;
                }

                setExportingImage(false);
              })
              .catch((err) => {
                console.error("❌ PNG export failed:", err);
                if (tableScroll) {
                  tableScroll.style.height = originalHeight;
                  tableScroll.style.overflow = originalOverflow;
                }
                setExportingImage(false);
              });
          }, 50); // small pause to avoid blocking UI
        });
      }, 50);
    }, 200);
  };

  // CSV Export Function
  const exportToCSV = () => {
    const dealersData = getSortedDealersForCallLogs().slice(0, tableLength);

    // Create CSV headers
    const headers = [
      "Dealer Name",
      "Total Calls",
      "Outgoing Calls",
      "Incoming Calls",
      "Connected Calls",
      "Declined Calls",
      "Total Duration",
    ];

    // Create CSV rows
    const csvRows = dealersData.map((dealer) => {
      const dealerCalls = onGetDealerCalls(dealer);
      return [
        `"${dealer.dealerName.replace(/"/g, '""')}"`, // Escape quotes in dealer name
        dealerCalls?.totalCalls || 0,
        dealerCalls?.outgoing || 0,
        dealerCalls?.incoming || 0,
        dealerCalls?.connectedCalls || 0,
        dealerCalls?.declined || 0,
        `"${dealerCalls?.duration || "00:00"}"`,
      ];
    });

    // Combine headers and rows
    const csvContent = [
      headers.join(","),
      ...csvRows.map((row) => row.join(",")),
    ].join("\n");

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `dealer-calls-summary-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="table-section bg-white rounded-lg shadow-sm border border-gray-200 mx-auto w-full overflow-hidden">
      {/* Compact Table Header */}
      <div className="table-header px-3 py-2 border-b border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <h2 className="table-title text-xs font-bold text-gray-900">
            Dealer Summary — Calls
          </h2>
          <p className="table-subtitle text-xs font-medium text-gray-600">
            Call volumes and outcomes
          </p>
        </div>
        <div className="table-actions flex items-center gap-2 w-full sm:w-auto">
          <div id="tabs" className="flex gap-1 flex-wrap">
            {/* Compact Table & Chart Tabs */}
            <div className="nav-button-group font-bold rounded-sm overflow-hidden flex">
              <button
                className={`nav-button px-2 py-1 cursor-pointer text-xs font-bold hover:bg-gray-300 ${
                  dealerSummaryCallsViewType === "table"
                    ? "bg-[#222fb9] text-white"
                    : "bg-white text-[#222fb9] hover:bg-blue-50"
                }`}
                onClick={() => onSetDealerSummaryCallsViewType("table")}
              >
                <i className="fas fa-table mr-1 text-xs"></i>
                Table
              </button>
            </div>

            {/* Compact Data Type Dropdown */}
            <div className="nav-button-group">
              <select
                value={dealerSummaryCallsDataType}
                onChange={(e) =>
                  onSetDealerSummaryCallsDataType(e.target.value)
                }
                className="time-dropdown px-2 py-1 cursor-pointer text-xs font-semibold border border-gray-300 rounded-sm bg-white hover:bg-gray-300 text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#222fb9] focus:border-transparent w-full"
              >
                <option value="enquiries">Enquiries</option>
                <option value="coldcalls">Cold Calls</option>
              </select>
            </div>
          </div>
          {/* ✅ Export Buttons */}
          {dealerSummaryCallsViewType === "table" && (
            <div className="flex gap-2">
              <button
                className="btn-export px-3 py-1 bg-[#222fb9] cursor-pointer border-gray-300 rounded text-xs font-medium text-white hover:bg-gray-300 flex items-center gap-1 transition-colors"
                onClick={exportToCSV}
              >
                <i className="fas fa-download text-[10px]"></i>
                Export CSV
              </button>
              <button
                className={`btn-export px-3 py-1 border-gray-300 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
                  exportingImage
                    ? "bg-gray-400 text-white cursor-not-allowed opacity-75"
                    : "bg-[#222fb9] text-white hover:bg-gray-300 cursor-pointer"
                }`}
                onClick={exportDealerCallsImagePNG}
                disabled={exportingImage}
              >
                <i className="fas fa-image text-[10px]"></i>
                {exportingImage ? "Exporting..." : "Export PNG"}
              </button>
            </div>
          )}
        </div>
      </div>

      {dealerSummaryCallsViewType === "table" ? (
        <div className="table-container p-2">
          <div className="table-scroll overflow-auto">
            <table className="data-table calls-table w-full compact-table min-w-[800px]">
              <thead className="table-thead bg-gray-50">
                <tr>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-900 border-r border-gray-200 sticky left-0 bg-gray-50 z-20">
                    Dealer
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Total
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Outgoing
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Incoming
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Connected
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Declined
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    Duration
                  </th>
                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900  border-r border-gray-200 whitespace-nowrap">
                    Avg Duration
                  </th>

                  <th className="px-4 py-2 text-center text-xs font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                    No. of Calls
                  </th>
                </tr>
              </thead>
              <tbody>
                {getSortedDealersForCallLogs()
                  .slice(0, tableLength)
                  .map((dealer, index) => (
                    <React.Fragment key={dealer.dealerId}>
                      <tr
                        className={`table-row hover:bg-blue-50 transition-colors dealer-row ${
                          index % 2 === 0 ? "bg-white" : "bg-gray-50"
                        }`}
                      >
                        {/* Dealer Name Column - Left Aligned */}
                        <td className="sticky left-0 bg-inherit z-10 border-r border-gray-200 px-3 py-2 text-left text-gray-900 min-w-[100px]">
                          <button
                            className="expand-btn flex items-center cursor-pointer gap-2 text-[#222fb9] hover:text-[#1a259c] transition-colors w-full text-left"
                            onClick={(e) => onToggleCallLogsRow(e, dealer)}
                          >
                            <svg
                              className={`w-3 h-3 transform transition-transform duration-200 ${
                                expandedRow === dealer.dealerId
                                  ? "rotate-90"
                                  : "rotate-0"
                              }`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                            <span className="font-semibold text-xs truncate">
                              {dealer.dealerName}
                            </span>
                          </button>
                        </td>

                        {/* Total calls */}
                        {/* Total calls */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div
                            className={`flex items-center justify-center gap-1 ${
                              (onGetDealerCalls(dealer)?.totalCalls || 0) < 60
                                ? "text-red-600 font-bold"
                                : "text-gray-900 font-semibold"
                            }`}
                          >
                            {/* Phone icon */}
                            <svg
                              className="w-2 h-2"
                              fill="currentColor"
                              viewBox="0 0 16 16"
                            >
                              <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.569 17.569 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.459L5.482 8.062a1.745 1.745 0 0 1-.46-1.657l.548-2.19a.678.678 0 0 0-.122-.58L3.654 1.328zM1.884.511a1.745 1.745 0 0 1 2.612.163L6.29 2.98c.329.423.445.974.315 1.494l-.547 2.19a.678.678 0 0 0 .178.643l2.457 2.457a.678.678 0 0 0 .644.178l2.189-.547a1.745 1.745 0 0 1 1.494.315l2.306 1.794c.829.645.905 1.87.163 2.611l-1.034 1.034c-.74.74-1.846 1.065-2.877.702a18.634 18.634 0 0 1-7.01-4.42 18.634 18.634 0 0 1-4.42-7.009c-.362-1.03-.037-2.137.703-2.877L1.885.511z" />
                            </svg>
                            <span className="text-xs">
                              {onGetDealerCalls(dealer)?.totalCalls || 0}
                            </span>
                          </div>
                        </td>
                        {/* Outgoing */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center text-green-600">
                            <span className="text-xs mr-0.5 font-semibold">
                              ↑
                            </span>
                            <span className="text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.outgoing || 0}
                            </span>
                          </div>
                        </td>

                        {/* Incoming */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center text-green-600">
                            <span className="text-xs mr-0.5 font-semibold">
                              ↓
                            </span>
                            <span className="text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.incoming || 0}
                            </span>
                          </div>
                        </td>

                        {/* Connected */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center">
                            <span
                              className={`flex items-center justify-center w-3 h-3 rounded-full text-white text-[10px] font-bold mr-1 ${
                                (onGetDealerCalls(dealer)?.connectedCalls ||
                                  0) < 30
                                  ? "bg-red-500"
                                  : "bg-[#222fb9]"
                              }`}
                            >
                              ✓
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                (onGetDealerCalls(dealer)?.connectedCalls ||
                                  0) < 30
                                  ? "text-red-500"
                                  : "text-[#222fb9]"
                              }`}
                            >
                              {onGetDealerCalls(dealer)?.connectedCalls || 0}
                            </span>
                          </div>
                        </td>

                        {/* Declined */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center">
                            <span className="flex items-center justify-center w-3 h-3 rounded-full bg-red-500 text-white text-[10px] font-bold mr-1">
                              ✗
                            </span>
                            <span className="text-red-500 text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.declined || 0}
                            </span>
                          </div>
                        </td>

                        {/* Duration */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center text-gray-700">
                            <span className="text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.duration || "00:00"}
                            </span>
                          </div>
                        </td>

                        {/* 🟦 Avg Duration column (shows 0 if data not yet available) */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center text-gray-700">
                            <span className="text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.avgConnected ?? 0}
                            </span>
                          </div>
                        </td>

                        {/* 🟩 Number of Calls column (shows 0 if data not yet available) */}
                        <td className="px-2 py-2 text-center border-r border-gray-200 whitespace-nowrap">
                          <div className="flex items-center justify-center text-gray-700">
                            <span className="text-xs font-semibold">
                              {onGetDealerCalls(dealer)?.callsAbove1Min ?? 0}
                            </span>
                          </div>
                        </td>
                      </tr>

                      {/* User call logs sub-row */}
                      {expandedRow === dealer.dealerId &&
                        userCallLogs[dealer.dealerId]?.length && (
                          <UserCallLogsSubTable
                            dealer={dealer}
                            userCallLogs={userCallLogs[dealer.dealerId]}
                            onGetSortedCallLogs={onGetSortedCallLogs}
                          />
                        )}
                    </React.Fragment>
                  ))}
              </tbody>
            </table>
          </div>

          {/* Compact Show More/Less buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-center mt-2 gap-2">
            <div className="text-xs font-semibold text-gray-500">
              Showing{" "}
              {Math.min(tableLength, getSortedDealersForCallLogs().length)} of{" "}
              {getSortedDealersForCallLogs().length} dealers
            </div>
            <div className="flex gap-1 self-end sm:self-auto">
              {tableLength < getSortedDealersForCallLogs().length && (
                <button
                  className="btn btn-primary px-2 py-1 cursor-pointer bg-[#222fb9] text-white rounded-sm  hover:bg-gray-300 transition-colors font-bold flex items-center gap-1 text-xs"
                  onClick={() => setTableLength((prev) => prev + 10)}
                >
                  <i className="fas fa-chevron-down text-xs"></i>
                  Show More
                </button>
              )}
              {tableLength > 10 &&
                getSortedDealersForCallLogs().length > 10 && (
                  <button
                    className="btn btn-secondary px-2 py-1 cursor-pointer bg-[#222fb9] text-white rounded-sm  hover:bg-gray-300 transition-colors font-bold flex items-center gap-1 text-xs"
                    onClick={() => setTableLength(10)}
                  >
                    <i className="fas fa-chevron-up text-xs"></i>
                    Show Less
                  </button>
                )}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-2">
          <BarChart
            data={getChartData()}
            title="Dealer-wise Calls Analysis"
            height={500}
            showLegend={true}
          />
        </div>
      )}
    </div>
  );
};

export default DealerSummaryTable;
