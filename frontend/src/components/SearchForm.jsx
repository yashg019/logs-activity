import React, { useState } from "react";
import axios from "axios";

export default function SearchForm() {
  const [filters, setFilters] = useState({
    serialno: "", version: "", account_id: "", instance_id: "",
    srcaddr: "", dstaddr: "", srcport: "", dstport: "", protocol: "",
    packets: "", bytes: "", starttime: "", endtime: "", action: "",
    log_status: "", filename: "",
  });
  const [results, setResults] = useState([]);
  const [timeTaken, setTimeTaken] = useState("");
  const [searched, setSearched] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  const search = async (pageNum = 1) => {
    setSearched(true);
    try {
      const params = new URLSearchParams({ ...filters, page: pageNum });
      const { data } = await axios.get("http://localhost:8000/search/?" + params);

      setResults(data.results || []);
      setTimeTaken(data.search_time || "");
      setPage(pageNum);
      setHasNext(!!data.next);
      setHasPrev(!!data.previous);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 mt-6 max-w-4xl mx-auto">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">Search Events</h3>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        {Object.entries(filters).map(([key, val]) => (
          <input
            key={key}
            value={val}
            placeholder={key}
            onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        ))}
      </div>

      <button
        onClick={() => search(1)}
        className="bg-green-600 text-white px-5 py-2 rounded-md hover:bg-green-700 transition"
      >
        Search
      </button>

      {searched && (
        <div className="mt-5">
          <p className="text-sm text-gray-600 mb-2">
            Search time: {timeTaken || "—"}
          </p>

          {results.length === 0 ? (
            <p className="text-gray-500 italic">No events found.</p>
          ) : (
            <>
              <ul className="space-y-2 mb-4">
                {results.map((r, i) => (
                  <li
                    key={i}
                    className="bg-gray-50 border border-gray-200 p-3 rounded-md text-sm text-gray-700"
                  >
                    <div>
                      <span className="font-medium text-blue-600">Event:</span>{" "}
                      {r.srcaddr} → {r.dstaddr} | Action: {r.action} | Status:{" "}
                      {r.log_status || "OK"}
                    </div>
                    <div className="text-gray-600  mt-1">
                      Serial: {r.serialno} | Ver: {r.version} | Acc: {r.account_id} | Inst:{" "}
                      {r.instance_id} | SrcPort: {r.srcport} | DstPort: {r.dstport} | Proto:{" "}
                      {r.protocol} | Bytes: {r.bytes}
                    </div>
                  </li>
                ))}
              </ul>

              {/* Pagination */}
              <div className="flex justify-center items-center gap-4">
                <button
                  onClick={() => search(page - 1)}
                  disabled={!hasPrev}
                  className={`px-4 py-1.5 rounded-md text-sm transition ${
                    hasPrev
                      ? "bg-gray-300 hover:bg-gray-400"
                      : "bg-gray-200 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  ← Prev
                </button>

                <span className="text-gray-700 text-sm font-medium">Page {page}</span>

                <button
                  onClick={() => search(page + 1)}
                  disabled={!hasNext}
                  className={`px-4 py-1.5 rounded-md text-sm transition ${
                    hasNext
                      ? "bg-gray-300 hover:bg-gray-400"
                      : "bg-gray-200 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  Next →
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
