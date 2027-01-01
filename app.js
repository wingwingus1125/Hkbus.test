(() => {
      const CURRENT_PAGE = (document.body && document.body.getAttribute('data-page')) || 'search';
      const PAGE_FILES = {
        search: 'index.html',
        mtr: 'mtr.html',
        bookmarks: 'bookmarks.html',
        nearby: 'nearby.html',
      };

      function onEl(id, event, handler) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(event, handler);
        return el;
      }

      function navigateToSearchRoute(payload) {
        try { sessionStorage.setItem('hk_transit_pending_jump', JSON.stringify(payload || {})); } catch (_) {}
        const q = new URLSearchParams();
        if (payload && payload.op) q.set('op', payload.op);
        if (payload && payload.route) q.set('route', payload.route);
        if (payload && payload.bound) q.set('bound', payload.bound);
        window.location.href = `index.html?${q.toString()}`;
      }

      function navigateToMtrLine(lineCode, staCode, dir) {
        const q = new URLSearchParams();
        if (lineCode) q.set('line', lineCode);
        if (staCode) q.set('sta', staCode);
        if (dir) q.set('dir', dir);
        window.location.href = `mtr.html?${q.toString()}`;
      }
      // =========================================================================
      // CONSTANTS & API ENDPOINTS (DATA.GOV.HK Official Public HTTPS APIs)
      // =========================================================================
      const API = {
        KMB_ROUTES: 'https://data.etabus.gov.hk/v1/transport/kmb/route/',
        KMB_STOPS: 'https://data.etabus.gov.hk/v1/transport/kmb/stop',
        KMB_STOP_DETAIL: (id) => `https://data.etabus.gov.hk/v1/transport/kmb/stop/${encodeURIComponent(id)}`,
        KMB_ROUTE_STOP: (route, dir, svc) => `https://data.etabus.gov.hk/v1/transport/kmb/route-stop/${encodeURIComponent(route)}/${dir}/${encodeURIComponent(svc)}`,
        KMB_ETA: (stopId, route, svc) => `https://data.etabus.gov.hk/v1/transport/kmb/eta/${encodeURIComponent(stopId)}/${encodeURIComponent(route)}/${encodeURIComponent(svc)}`,
        KMB_ROUTE_ETA: (route, svc) => `https://data.etabus.gov.hk/v1/transport/kmb/route-eta/${encodeURIComponent(route)}/${encodeURIComponent(svc)}`,

        CTB_ROUTES: 'https://rt.data.gov.hk/v2/transport/citybus/route/CTB',
        CTB_ROUTE_STOP: (route, dir) => `https://rt.data.gov.hk/v2/transport/citybus/route-stop/CTB/${encodeURIComponent(route)}/${dir}`,
        CTB_STOP_DETAIL: (id) => `https://rt.data.gov.hk/v2/transport/citybus/stop/${encodeURIComponent(id)}`,
        CTB_ETA: (stopId, route) => `https://rt.data.gov.hk/v2/transport/citybus/eta/CTB/${encodeURIComponent(stopId)}/${encodeURIComponent(route)}`,

        GMB_ROUTES: 'https://data.etagmb.gov.hk/route',
        GMB_ROUTE_DETAIL: (region, code) => `https://data.etagmb.gov.hk/route/${encodeURIComponent(region)}/${encodeURIComponent(code)}`,
        GMB_ROUTE_STOP: (routeId, routeSeq) => `https://data.etagmb.gov.hk/route-stop/${encodeURIComponent(routeId)}/${encodeURIComponent(routeSeq)}`,
        GMB_STOP_DETAIL: (stopId) => `https://data.etagmb.gov.hk/stop/${encodeURIComponent(stopId)}`,
        GMB_ETA: (routeId, routeSeq, stopSeq) => `https://data.etagmb.gov.hk/eta/route-stop/${encodeURIComponent(routeId)}/${encodeURIComponent(routeSeq)}/${encodeURIComponent(stopSeq)}`,

        FARE_DB_PRIMARY: 'https://hkbus.github.io/hk-bus-crawling/routeFareList.min.json',
        FARE_DB_FALLBACK: 'https://data.hkbus.app/routeFareList.min.json',
        LANDSD_BASEMAP: 'https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/{z}/{x}/{y}.png',
        LANDSD_LABEL: (lang) => `https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/label/hk/${lang === 'en' ? 'en' : 'tc'}/WGS84/{z}/{x}/{y}.png`,
        ROUTE_WAYPOINTS: (gtfsId, bound) => `https://hkbus.github.io/route-waypoints/${encodeURIComponent(gtfsId)}-${encodeURIComponent(bound)}.json`,
        MTR_WAYPOINTS: (lineCode) => `https://hkbus.github.io/route-waypoints/${encodeURIComponent(lineCode)}.json`,
        MTR_SCHEDULE: (line, sta) => `https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php?line=${encodeURIComponent(line)}&sta=${encodeURIComponent(sta)}`,
      };

      const STORAGE_KEYS = {
        BOOKMARKS: 'hk_transit_eta_bookmarks_v1',
        SAVED_PLACES: 'hk_transit_eta_saved_places_v1',
        LAST_NEARBY_CENTER: 'hk_transit_eta_last_nearby_v1',
        FARE_DB_CACHE: 'hk_transit_eta_faredb_cache_v1',
        THEME: 'hk_transit_eta_theme_v1',
        LANG: 'hk_transit_eta_lang_v1',
      };

      // =========================================================================
      // I18N DICTIONARY
      // =========================================================================
      const I18N = {
        tc: {
          appTitle: '香港巴士小巴到站',
          liveConnected: '即時連線 DATA.GOV.HK',
          demoBannerStatus: '示範模式（模擬即時數據）',
          tabSearch: '路線查詢',
          tabMtr: '港鐵查詢',
          tabBookmarks: '常用站點',
          tabNearby: '附近交通',
          nearbyGpsBtn: '開啟 GPS 定位',
          nearbyUpdateLocBtn: '更新定位',
          nearbyUpdatedToMapCenter: '已更新定位至目前地圖中心',
          nearbySelectedStopTitle: '已選車站路線',
          nearbyAddSavedPlace: '加到常用地點',
          nearbySearchPlaceBtn: '搜尋地點',
          nearbyDoSearchBtn: '搜尋',
          nearbySearchPlacePlaceholder: '輸入香港地點、商場、醫院、屋苑或街道（例如：海港城、明愛醫院）...',
          nearbySearchingPlace: '正在搜尋香港地點...',
          nearbySearchNoResult: '找不到相符的香港地點，請嘗試其他關鍵字。',
          nearbySearchSelected: (n) => `已定位至「${n}」`,
          nearbySrcGov: '香港地址',
          nearbySrcMap: '地圖地點',
          nearbySrcStop: '附近車站',
          backupBtn: '備份',
          backupTitle: '備份與還原設定',
          backupExportHeading: '匯出常用站點及常用地點',
          backupCopyCode: '複製備份碼',
          backupDownloadJson: '下載 JSON 檔',
          backupImportHeading: '還原備份碼或 JSON 檔案',
          backupApplyCode: '套用還原',
          backupUploadJson: '選擇 JSON 檔',
          backupInputPlaceholder: '貼上備份碼或 JSON 內容...',
          backupStatusOk: '瀏覽器本機儲存運作正常（已同時寫入多重備援儲存）。',
          backupStatusRestricted: '偵測到目前處於嵌入式網頁（如 Google Sites），瀏覽器會限制或重設本機儲存。系統已自動啟用多重備援儲存，建議使用下方「複製備份碼」或「下載 JSON 檔」永久保存，換機或重開時一貼即可還原。',
          backupCounts: (b, p) => `常用站點 ${b} 個・常用地點 ${p} 個`,
          backupCopied: '已複製備份碼到剪貼簿',
          backupDownloaded: '已下載 JSON 備份檔',
          backupRestored: (b, p) => `已還原 ${b} 個常用站點及 ${p} 個常用地點`,
          backupInvalid: '備份碼或 JSON 格式無效，請檢查後重試',
          backupUrlHeading: 'iPhone Safari 專屬書籤網址',
          backupUrlDesc: '把所有常用站點及常用地點寫入網址列，存成 Safari 書籤或加入主畫面，日後每次開啟即自動載入。',
          backupUrlBtn: '一鍵產生並複製專屬書籤網址',
          backupUrlCopied: '已更新網址列並複製專屬書籤網址！',
          backupUrlTipStandalone: '網址列已更新！現在按 Safari「分享 → 加入書籤」或「加入主畫面」，日後每次開啟即可自動載入。',
          backupUrlTipEmbedded: '已複製專屬書籤網址！建議直接用瀏覽器開啟此網址並存為 Safari 書籤，每次開啟即自動載入。',
          backupUrlLoaded: (b, p) => `已從專屬書籤網址自動載入 ${b} 個常用站點及 ${p} 個常用地點`,
          nearbySavedPlacesLabel: '常用地點：',
          nearbySaveBtn: '儲存',
          nearbyCancelBtn: '取消',
          nearbyPlaceNamePlaceholder: '輸入常用地點名稱（例如：屋企、公司、醫院）...',
          nearbyPlaceNameRequired: '請先輸入常用地點名稱',
          nearbyPlaceSaved: (n) => `已儲存常用地點「${n}」`,
          nearbyPlaceRemoved: (n) => `已移除常用地點「${n}」`,
          nearbyJumpedToPlace: (n) => `已切換至常用地點「${n}」`,
          nearbyGpsLocating: '正在定位...',
          nearbyGpsSuccess: '已定位至目前位置',
          nearbyGpsDenied: '無法取得 GPS 權限，請直接點擊地圖選擇地點',
          nearbyGpsUnsupported: '此裝置不支援 GPS，請點擊地圖選擇地點',
          nearbyMapHint: '點擊地圖或拖曳藍點即可選擇地點',
          nearbyQuickPick: '快速定位：',
          nearbyModeDistance: '按距離表列',
          nearbyModeGrouped: '按交通類型分類',
          nearbyModeDistrict: '按途經地區 (18區)',
          nearbyDedupRoutes: '隱藏重覆路線',
          nearbyDistrict18Label: '途經地區 (18區)：',
          nearbyDistrict18All: '全港18區',
          nearbyDistrict18GroupBtn: '按18區分類顯示',
          nearbyDistrict18FlatBtn: '返回距離表列',
          nearbyColDist: '距離',
          nearbyColType: '交通類型',
          nearbyColStop: '車站名稱',
          nearbyColRoutes: '途經路線（點擊查班次）',
          nearbySummary: (n, r) => `共找到 ${n} 個車站（${r >= 1000 ? (r/1000)+'km' : r+'m'} 內）`,
          nearbyEmpty: '此範圍內暫未找到符合的車站，請擴大範圍或點擊地圖其他位置。',
          nearbyLoadingDb: '正在載入全港車站座標資料庫...',
          nearbyClickRouteHint: '點擊路線查看即時到站；連按站名3下開地圖',
          keypad: '鍵盤',
          opAll: '全部',
          opKmb: '九巴 / 龍運',
          opKmbShort: '九巴',
          opCtb: '城巴',
          opGmb: '專線小巴',
          opGmbShort: '小巴',
          opMtr: '港鐵重鐵',
          opMtrShort: '港鐵',
          jointKmbCtbBadge: '九巴／城巴聯營',
          regionLabel: '地區：',
          regionAll: '全港',
          regionHKI: '港島',
          regionKLN: '九龍',
          regionNT: '新界',
          groupCustom: '自訂次序',
          groupByRegion: '按地區分類',
          groupByOp: '按交通分類',
          moveUp: '上移',
          moveDown: '下移',
          noBmMatch: '沒有符合此分類的收藏車站。',
          searchPlaceholder: '輸入路線號碼或地點 (例如 2A, 101, 45M, 旺角)...',
          stopFilterPlaceholder: '篩選沿途站名...',
          selectRouteTitle: '請選擇一條巴士或小巴路線',
          selectRouteDesc: '在左側搜尋路線號碼或目的地，即可查看沿途車站及即時預計到站時間（每 30 秒自動更新），並可將常用車站加入收藏。',
          refreshNow: '更新',
          refreshAll: '全部更新',
          bookmarksTitle: '常用站點即時看板',
          bookmarksSubtitle: '已收藏的巴士及小巴站點會在此同步顯示最新到站時間',
          noBookmarksTitle: '尚未收藏任何車站',
          noBookmarksDesc: '在「路線查詢」中點選任何車站旁的星號圖示，即可將上下班或日常常用的巴士、小巴站固定於此，打開頁面即睇即時班次。',
          goSearch: '前往搜尋路線',
          footerNote: '資料來源：香港特別行政區政府「資料一線通」開放數據（九巴/龍運、城巴、運輸署專線小巴實時到站 API）• 預計到站時間僅供參考',
          toPrefix: '往 ',
          arriving: '即將到達',
          minUnit: ' 分鐘',
          noEta: '暫無班次資料 / 尾班車已過',
          etaDisabled: '此站暫停實時到站預報',
          loadingRoutes: '正在載入香港路線資料...',
          loadingStops: '正在載入沿途車站...',
          loadingEta: '查詢實時班次中...',
          specialTrip: '特別班次',
          outbound: '去程',
          inbound: '回程',
          stopsCount: (n) => `共 ${n} 個車站`,
          routesFound: (n, total) => `找到 ${n} 條路線（共 ${total} 條）`,
          loadMore: (rem) => `載入更多路線（尚餘 ${rem} 條）`,
          noRouteMatch: '找不到符合條件的路線，請嘗試其他號碼或關鍵字。',
          noStopMatch: '找不到符合的車站名稱。',
          addedBookmark: '已加入常用站點',
          removedBookmark: '已從常用站點移除',
          gmbTapToLoad: '專線小巴 • 點選查看方向與車站',
          etaError: '無法讀取到站時間，請稍後重試',
          apiPartialWarn: '部分官方 API 暫時未能連線，您可重試或切換至示範模式測試介面。',
          updatedAt: '更新於',
          clickToViewEta: '點選查看即時到站',
          remove: '移除',
          viewRoute: '查看路線',
          fullFare: '全程',
          holidayFare: '假日',
          terminusStop: '終點站',
          fareLoading: '載入收費中...',
          fareUnavailable: '暫無收費',
          tripleTapHint: '站名連按3下開地圖',
          tripleTapTooltip: '連按 3 下於 Google Maps 查看車站位置',
          openingMaps: (name) => `正在 Google Maps 開啟「${name}」位置...`,
          vehicleAtStop: '車輛即將到達此站',
          vehicleApproaching: (m) => `車輛正駛近此站（約 ${m} 分鐘）`,
          mtrHeavyRailHeader: '港鐵重鐵路線（10 條）',
          mtrTapHint: '點選路線查看即時列車',
          mtrSelectTitle: '請選擇一條港鐵重鐵路線',
          mtrSelectDesc: '涵蓋全港 10 條港鐵重鐵路線，即時查詢雙向月台及下班車到站時間。',
          mtrSearchPlaceholder: '搜尋港鐵路線或車站 (例如 旺角, 金鐘, 屯馬綫)...',
          mtrClickStationHint: '點選車站展開雙向即時列車（站名連按3下開地圖）',
          mtrPlatform: (p) => `${p} 號月台`,
          mtrDelayWarn: '列車服務受阻 / 延誤',
          mtrNoTrain: '暫無列車班次 / 非服務時間',
          mtrViaRacecourse: '經馬場',
          mtrStationsCount: (n) => `共 ${n} 個車站`,
        },
        en: {
          appTitle: 'HK Bus & Minibus ETA',
          liveConnected: 'Live via DATA.GOV.HK',
          demoBannerStatus: 'Demo Mode (Simulated Live ETA)',
          tabSearch: 'Routes',
          tabMtr: 'MTR',
          tabBookmarks: 'Bookmarks',
          tabNearby: 'Nearby',
          nearbyGpsBtn: 'Use GPS',
          nearbyUpdateLocBtn: 'Update Location',
          nearbyUpdatedToMapCenter: 'Updated location to current map center',
          nearbySelectedStopTitle: 'Selected Stop Routes',
          nearbyAddSavedPlace: 'Save Place',
          nearbySearchPlaceBtn: 'Search Place',
          nearbyDoSearchBtn: 'Search',
          nearbySearchPlacePlaceholder: 'Search HK place, mall, hospital, estate or street...',
          nearbySearchingPlace: 'Searching Hong Kong places...',
          nearbySearchNoResult: 'No matching Hong Kong places found. Try another keyword.',
          nearbySearchSelected: (n) => `Located to "${n}"`,
          nearbySrcGov: 'HK Address',
          nearbySrcMap: 'Map Place',
          nearbySrcStop: 'Transit Stop',
          backupBtn: 'Backup',
          backupTitle: 'Backup & Restore',
          backupExportHeading: 'Export Bookmarks & Saved Places',
          backupCopyCode: 'Copy Backup Code',
          backupDownloadJson: 'Download JSON',
          backupImportHeading: 'Restore from Code or JSON File',
          backupApplyCode: 'Restore Now',
          backupUploadJson: 'Choose JSON File',
          backupInputPlaceholder: 'Paste backup code or JSON here...',
          backupStatusOk: 'Browser local storage is active (with multi-layer fallback enabled).',
          backupStatusRestricted: 'Embedded site storage restriction detected (e.g. Google Sites). Multi-layer fallback is active; use Copy Backup Code or Download JSON below to keep your data permanently across reloads or devices.',
          backupCounts: (b, p) => `${b} bookmarks · ${p} saved places`,
          backupCopied: 'Backup code copied to clipboard',
          backupDownloaded: 'Downloaded JSON backup file',
          backupRestored: (b, p) => `Restored ${b} bookmarks and ${p} saved places`,
          backupInvalid: 'Invalid backup code or JSON format',
          backupUrlHeading: 'iPhone Safari Bookmark URL',
          backupUrlDesc: 'Encode all bookmarks & saved places into the URL so saving it as a Safari bookmark auto-loads your data every time.',
          backupUrlBtn: 'Generate & Copy Bookmark URL',
          backupUrlCopied: 'Bookmark URL generated and copied!',
          backupUrlTipStandalone: 'Address bar updated! Tap Safari Share → Add Bookmark or Add to Home Screen to auto-load every time.',
          backupUrlTipEmbedded: 'Bookmark URL copied! Open it directly in Safari and save as a bookmark to auto-load every time.',
          backupUrlLoaded: (b, p) => `Auto-loaded ${b} bookmarks and ${p} saved places from Bookmark URL`,
          nearbySavedPlacesLabel: 'Saved Places:',
          nearbySaveBtn: 'Save',
          nearbyCancelBtn: 'Cancel',
          nearbyPlaceNamePlaceholder: 'Enter place name (e.g. Home, Office, Hospital)...',
          nearbyPlaceNameRequired: 'Please enter a name for this place',
          nearbyPlaceSaved: (n) => `Saved place "${n}"`,
          nearbyPlaceRemoved: (n) => `Removed saved place "${n}"`,
          nearbyJumpedToPlace: (n) => `Switched to "${n}"`,
          nearbyGpsLocating: 'Locating...',
          nearbyGpsSuccess: 'Located to your current position',
          nearbyGpsDenied: 'GPS unavailable or denied — tap the map to pick a spot',
          nearbyGpsUnsupported: 'GPS not supported — tap the map to pick a spot',
          nearbyMapHint: 'Tap map or drag pin to choose a location',
          nearbyQuickPick: 'Quick:',
          nearbyModeDistance: 'By Distance',
          nearbyModeGrouped: 'Group by Type',
          nearbyModeDistrict: 'By District (18)',
          nearbyDedupRoutes: 'Hide Duplicate Routes',
          nearbyDistrict18Label: 'Passing Districts (18):',
          nearbyDistrict18All: 'All 18 Districts',
          nearbyDistrict18GroupBtn: 'Group by 18 Districts',
          nearbyDistrict18FlatBtn: 'Back to Distance List',
          nearbyColDist: 'Dist',
          nearbyColType: 'Type',
          nearbyColStop: 'Stop / Station',
          nearbyColRoutes: 'Routes (tap for ETA)',
          nearbySummary: (n, r) => `${n} stops within ${r >= 1000 ? (r/1000)+'km' : r+'m'}`,
          nearbyEmpty: 'No matching stops within this radius. Try expanding the radius or tapping another spot on the map.',
          nearbyLoadingDb: 'Loading Hong Kong stop coordinates database...',
          nearbyClickRouteHint: 'Tap a route for live ETA; triple-tap stop name for Google Maps',
          keypad: 'Keypad',
          opAll: 'All',
          opKmb: 'KMB / LWB',
          opKmbShort: 'KMB',
          opCtb: 'Citybus',
          opGmb: 'Minibus',
          opGmbShort: 'GMB',
          opMtr: 'MTR Heavy Rail',
          opMtrShort: 'MTR',
          jointKmbCtbBadge: 'KMB + CTB Joint',
          regionLabel: 'Region:',
          regionAll: 'All HK',
          regionHKI: 'HK Island',
          regionKLN: 'Kowloon',
          regionNT: 'New Terr.',
          groupCustom: 'Custom Order',
          groupByRegion: 'By Region',
          groupByOp: 'By Type',
          moveUp: 'Move Up',
          moveDown: 'Move Down',
          noBmMatch: 'No bookmarked stops match this filter.',
          searchPlaceholder: 'Route no. or destination (e.g. 2A, 101, 45M, Mong Kok)...',
          stopFilterPlaceholder: 'Filter stops...',
          selectRouteTitle: 'Select a Bus or Minibus Route',
          selectRouteDesc: 'Search by route number or destination on the left to view stops, live arrival countdowns (auto-refresh every 30s), and bookmark frequent stops.',
          refreshNow: 'Refresh',
          refreshAll: 'Refresh All',
          bookmarksTitle: 'Bookmarked Stops Live Board',
          bookmarksSubtitle: 'Your pinned bus and green minibus stops update automatically here',
          noBookmarksTitle: 'No Bookmarked Stops Yet',
          noBookmarksDesc: 'Tap the star icon next to any stop in Route Search to pin your daily commute stops here for instant live ETAs.',
          goSearch: 'Browse Routes',
          footerNote: 'Data: HKSAR DATA.GOV.HK Open Data APIs (KMB/LWB, Citybus, TD Green Minibus) • Arrival times are for reference only',
          toPrefix: 'To ',
          arriving: 'Arriving',
          minUnit: ' min',
          noEta: 'No upcoming departures / Service ended',
          etaDisabled: 'Real-time ETA disabled for this stop',
          loadingRoutes: 'Loading Hong Kong routes...',
          loadingStops: 'Loading route stops...',
          loadingEta: 'Fetching live ETA...',
          specialTrip: 'Special',
          outbound: 'Outbound',
          inbound: 'Inbound',
          stopsCount: (n) => `${n} stops`,
          routesFound: (n, total) => `${n} routes matched (${total} total)`,
          loadMore: (rem) => `Load more routes (${rem} remaining)`,
          noRouteMatch: 'No matching routes found. Try another number or keyword.',
          noStopMatch: 'No matching stops found.',
          addedBookmark: 'Added to Bookmarks',
          removedBookmark: 'Removed from Bookmarks',
          gmbTapToLoad: 'Green Minibus • Tap for directions & stops',
          etaError: 'Could not load ETA. Tap to retry.',
          apiPartialWarn: 'Some official APIs are temporarily unreachable. Retry or try Demo Mode.',
          updatedAt: 'Updated',
          clickToViewEta: 'Tap for live ETA',
          remove: 'Remove',
          viewRoute: 'View Route',
          fullFare: 'Full',
          holidayFare: 'Hol',
          terminusStop: 'Terminus',
          fareLoading: 'Loading fares...',
          fareUnavailable: 'No fare',
          tripleTapHint: 'Triple-tap stop for Maps',
          tripleTapTooltip: 'Triple-tap to view stop location on Google Maps',
          openingMaps: (name) => `Opening "${name}" in Google Maps...`,
          vehicleAtStop: 'Vehicle arriving at this stop',
          vehicleApproaching: (m) => `Vehicle approaching (~${m} min)`,
          mtrHeavyRailHeader: 'MTR Heavy Rail Lines (10)',
          mtrTapHint: 'Tap a line for live trains',
          mtrSelectTitle: 'Select an MTR Heavy Rail Line',
          mtrSelectDesc: 'Covers all 10 Hong Kong MTR heavy rail lines with real-time next-train arrivals and platform numbers.',
          mtrSearchPlaceholder: 'Search MTR line or station (e.g. Mong Kok, Admiralty, TML)...',
          mtrClickStationHint: 'Tap station for live trains (triple-tap name for Maps)',
          mtrPlatform: (p) => `Plat ${p}`,
          mtrDelayWarn: 'Train Service Delay',
          mtrNoTrain: 'No upcoming trains / Non-service hours',
          mtrViaRacecourse: 'Via Racecourse',
          mtrStationsCount: (n) => `${n} stations`,
        }
      };

      // =========================================================================
      // DEMO FALLBACK DATASET (Used ONLY if user explicitly activates Demo Mode)
      // =========================================================================
      const DEMO_ROUTES = [
        { key: 'KMB|2A|O|1', op: 'KMB', route: '2A', bound: 'O', serviceType: '1', origTc: '樂華', origEn: 'LOK WAH', destTc: '美孚', destEn: 'MEI FOO' },
        { key: 'KMB|2A|I|1', op: 'KMB', route: '2A', bound: 'I', serviceType: '1', origTc: '美孚', origEn: 'MEI FOO', destTc: '樂華', destEn: 'LOK WAH' },
        { key: 'KMB|101|O|1', op: 'KMB', route: '101', bound: 'O', serviceType: '1', origTc: '觀塘(裕民坊)', origEn: 'KWUN TONG (YUE MAN SQUARE)', destTc: '堅尼地城', destEn: 'KENNEDY TOWN' },
        { key: 'CTB|A21|O|1', op: 'CTB', route: 'A21', bound: 'O', serviceType: '1', origTc: '紅磡站', origEn: 'HUNG HOM STATION', destTc: '機場(地面運輸中心)', destEn: 'AIRPORT (GROUND TRANSPORTATION CENTRE)' },
        { key: 'CTB|720|O|1', op: 'CTB', route: '720', bound: 'O', serviceType: '1', origTc: '西灣河(嘉亨灣)', origEn: 'SAI WAN HO (GRAND PROMENADE)', destTc: '中環(港澳碼頭)', destEn: 'CENTRAL (MACAU FERRY)' },
        { key: 'GMB|KLN|45M', op: 'GMB', route: '45M', region: 'KLN', origTc: '明愛醫院', origEn: 'CARITAS MEDICAL CENTRE', destTc: '深水埗(基隆街)', destEn: 'SHAM SHUI PO (KI LUNG STREET)' },
        { key: 'GMB|HKI|1', op: 'GMB', route: '1', region: 'HKI', origTc: '中環(香港站)', origEn: 'CENTRAL (HONG KONG STATION)', destTc: '山頂', destEn: 'THE PEAK' },
        { key: 'GMB|NT|89B', op: 'GMB', route: '89B', region: 'NT', origTc: '荃灣(海盛路)', origEn: 'TSUEN WAN (HOI SHING ROAD)', destTc: '葵盛(葵孝街)', destEn: 'KWAI SHING (KWAI HAU STREET)' },
      ];

      const DEMO_STOPS = {
        'KMB|2A|O|1': [
          { seq: 1, stopId: 'DEMO_KMB_1', nameTc: '樂華總站', nameEn: 'LOK WAH BUS TERMINUS', fare: '6.4' },
          { seq: 2, stopId: 'DEMO_KMB_2', nameTc: '牛頭角下邨', nameEn: 'LOWER NGAU TAU KOK ESTATE', fare: '6.4' },
          { seq: 3, stopId: 'DEMO_KMB_3', nameTc: '旺角街市', nameEn: 'MONG KOK MARKET', fare: '5.6' },
          { seq: 4, stopId: 'DEMO_KMB_4', nameTc: '深水埗欽州街', nameEn: 'YEN CHOW STREET SHAM SHUI PO', fare: '5.6' },
          { seq: 5, stopId: 'DEMO_KMB_5', nameTc: '美孚總站', nameEn: 'MEI FOO BUS TERMINUS', fare: null },
        ],
        'GMB|KLN|45M': [
          { seq: 1, stopId: 'DEMO_GMB_1', nameTc: '明愛醫院懷明樓', nameEn: 'WAI MING BLOCK, CARITAS MEDICAL CENTRE', fare: '5.4' },
          { seq: 2, stopId: 'DEMO_GMB_2', nameTc: '蘇屋邨', nameEn: 'SO UK ESTATE', fare: '5.4' },
          { seq: 3, stopId: 'DEMO_GMB_3', nameTc: '長沙灣港鐵站', nameEn: 'CHEUNG SHA WAN MTR STATION', fare: '4.3' },
          { seq: 4, stopId: 'DEMO_GMB_4', nameTc: '深水埗基隆街', nameEn: 'KI LUNG STREET, SHAM SHUI PO', fare: null },
        ],
      };

      // =========================================================================
      // VERIFIED MTR HEAVY RAIL LINES & STATION CODES (Official DATA.GOV.HK Spec)
      // =========================================================================
      const MTR_LINES = [
        {
          code: 'TWL', nameTc: '荃灣綫', nameEn: 'Tsuen Wan Line', color: '#E60012',
          upTc: '往 荃灣', upEn: 'To Tsuen Wan', downTc: '往 中環', downEn: 'To Central',
          stations: [
            ['CEN','中環','Central'],['ADM','金鐘','Admiralty'],['TST','尖沙咀','Tsim Sha Tsui'],
            ['JOR','佐敦','Jordan'],['YMT','油麻地','Yau Ma Tei'],['MOK','旺角','Mong Kok'],
            ['PRE','太子','Prince Edward'],['SSP','深水埗','Sham Shui Po'],['CSW','長沙灣','Cheung Sha Wan'],
            ['LCK','荔枝角','Lai Chi Kok'],['MEF','美孚','Mei Foo'],['LAK','荔景','Lai King'],
            ['KWF','葵芳','Kwai Fong'],['KWH','葵興','Kwai Hing'],['TWH','大窩口','Tai Wo Hau'],
            ['TSW','荃灣','Tsuen Wan']
          ]
        },
        {
          code: 'KTL', nameTc: '觀塘綫', nameEn: 'Kwun Tong Line', color: '#00A040',
          upTc: '往 調景嶺', upEn: 'To Tiu Keng Leng', downTc: '往 黃埔', downEn: 'To Whampoa',
          stations: [
            ['WHA','黃埔','Whampoa'],['HOM','何文田','Ho Man Tin'],['YMT','油麻地','Yau Ma Tei'],
            ['MOK','旺角','Mong Kok'],['PRE','太子','Prince Edward'],['SKM','石硤尾','Shek Kip Mei'],
            ['KOT','九龍塘','Kowloon Tong'],['LOF','樂富','Lok Fu'],['WTS','黃大仙','Wong Tai Sin'],
            ['DIH','鑽石山','Diamond Hill'],['CHH','彩虹','Choi Hung'],['KOB','九龍灣','Kowloon Bay'],
            ['NTK','牛頭角','Ngau Tau Kok'],['KWT','觀塘','Kwun Tong'],['LAT','藍田','Lam Tin'],
            ['YAT','油塘','Yau Tong'],['TIK','調景嶺','Tiu Keng Leng']
          ]
        },
        {
          code: 'ISL', nameTc: '港島綫', nameEn: 'Island Line', color: '#0075C2',
          upTc: '往 柴灣', upEn: 'To Chai Wan', downTc: '往 堅尼地城', downEn: 'To Kennedy Town',
          stations: [
            ['KET','堅尼地城','Kennedy Town'],['HKU','香港大學','HKU'],['SYP','西營盤','Sai Ying Pun'],
            ['SHW','上環','Sheung Wan'],['CEN','中環','Central'],['ADM','金鐘','Admiralty'],
            ['WAC','灣仔','Wan Chai'],['CAB','銅鑼灣','Causeway Bay'],['TIH','天后','Tin Hau'],
            ['FOH','炮台山','Fortress Hill'],['NOP','北角','North Point'],['QUB','鰂魚涌','Quarry Bay'],
            ['TAK','太古','Tai Koo'],['SWH','西灣河','Sai Wan Ho'],['SKW','筲箕灣','Shau Kei Wan'],
            ['HFC','杏花邨','Heng Fa Chuen'],['CHW','柴灣','Chai Wan']
          ]
        },
        {
          code: 'TKL', nameTc: '將軍澳綫', nameEn: 'Tseung Kwan O Line', color: '#7D499D',
          upTc: '往 寶琳 / 康城', upEn: 'To Po Lam / LOHAS Park', downTc: '往 北角 / 調景嶺', downEn: 'To North Point / Tiu Keng Leng',
          stations: [
            ['NOP','北角','North Point'],['QUB','鰂魚涌','Quarry Bay'],['YAT','油塘','Yau Tong'],
            ['TIK','調景嶺','Tiu Keng Leng'],['TKO','將軍澳','Tseung Kwan O'],['LHP','康城','LOHAS Park'],
            ['HAH','坑口','Hang Hau'],['POA','寶琳','Po Lam']
          ]
        },
        {
          code: 'TCL', nameTc: '東涌綫', nameEn: 'Tung Chung Line', color: '#F7943E',
          upTc: '往 東涌', upEn: 'To Tung Chung', downTc: '往 香港', downEn: 'To Hong Kong',
          stations: [
            ['HOK','香港','Hong Kong'],['KOW','九龍','Kowloon'],['OLY','奧運','Olympic'],
            ['NAC','南昌','Nam Cheong'],['LAK','荔景','Lai King'],['TSY','青衣','Tsing Yi'],
            ['SUN','欣澳','Sunny Bay'],['TUC','東涌','Tung Chung']
          ]
        },
        {
          code: 'SIL', nameTc: '南港島綫', nameEn: 'South Island Line', color: '#BAC429',
          upTc: '往 海怡半島', upEn: 'To South Horizons', downTc: '往 金鐘', downEn: 'To Admiralty',
          stations: [
            ['ADM','金鐘','Admiralty'],['OCP','海洋公園','Ocean Park'],['WCH','黃竹坑','Wong Chuk Hang'],
            ['LET','利東','Lei Tung'],['SOH','海怡半島','South Horizons']
          ]
        },
        {
          code: 'EAL', nameTc: '東鐵綫', nameEn: 'East Rail Line', color: '#5EB6E4',
          upTc: '往 羅湖 / 落馬洲', upEn: 'To Lo Wu / Lok Ma Chau', downTc: '往 金鐘', downEn: 'To Admiralty',
          stations: [
            ['ADM','金鐘','Admiralty'],['EXC','會展','Exhibition Centre'],['HUH','紅磡','Hung Hom'],
            ['MKK','旺角東','Mong Kok East'],['KOT','九龍塘','Kowloon Tong'],['TAW','大圍','Tai Wai'],
            ['SHT','沙田','Sha Tin'],['FOT','火炭','Fo Tan'],['RAC','馬場','Racecourse'],
            ['UNI','大學','University'],['TAP','大埔墟','Tai Po Market'],['TWO','太和','Tai Wo'],
            ['FAN','粉嶺','Fanling'],['SHS','上水','Sheung Shui'],['LOW','羅湖','Lo Wu'],
            ['LMC','落馬洲','Lok Ma Chau']
          ]
        },
        {
          code: 'TML', nameTc: '屯馬綫', nameEn: 'Tuen Ma Line', color: '#9A3B26',
          upTc: '往 屯門', upEn: 'To Tuen Mun', downTc: '往 烏溪沙', downEn: 'To Wu Kai Sha',
          stations: [
            ['WKS','烏溪沙','Wu Kai Sha'],['MOS','馬鞍山','Ma On Shan'],['HEO','恆安','Heng On'],
            ['TSH','大水坑','Tai Shui Hang'],['SHM','石門','Shek Mun'],['CIO','第一城','City One'],
            ['STW','沙田圍','Sha Tin Wai'],['CKT','車公廟','Che Kung Temple'],['TAW','大圍','Tai Wai'],
            ['HIK','顯徑','Hin Keng'],['DIH','鑽石山','Diamond Hill'],['KAT','啟德','Kai Tak'],
            ['SUW','宋皇臺','Sung Wong Toi'],['TKW','土瓜灣','To Kwa Wan'],['HOM','何文田','Ho Man Tin'],
            ['HUH','紅磡','Hung Hom'],['ETS','尖東','East Tsim Sha Tsui'],['AUS','柯士甸','Austin'],
            ['NAC','南昌','Nam Cheong'],['MEF','美孚','Mei Foo'],['TWW','荃灣西','Tsuen Wan West'],
            ['KSR','錦上路','Kam Sheung Road'],['YUL','元朗','Yuen Long'],['LOP','朗屏','Long Ping'],
            ['TIS','天水圍','Tin Shui Wai'],['SIH','兆康','Siu Hong'],['TUM','屯門','Tuen Mun']
          ]
        },
        {
          code: 'AEL', nameTc: '機場快綫', nameEn: 'Airport Express', color: '#00888A',
          upTc: '往 機場 / 博覽館', upEn: 'To Airport / AsiaWorld-Expo', downTc: '往 香港', downEn: 'To Hong Kong',
          stations: [
            ['HOK','香港','Hong Kong'],['KOW','九龍','Kowloon'],['TSY','青衣','Tsing Yi'],
            ['AIR','機場','Airport'],['AWE','博覽館','AsiaWorld-Expo']
          ]
        },
        {
          code: 'DRL', nameTc: '迪士尼綫', nameEn: 'Disneyland Resort Line', color: '#F173AC',
          upTc: '往 迪士尼', upEn: 'To Disneyland Resort', downTc: '往 欣澳', downEn: 'To Sunny Bay',
          stations: [
            ['SUN','欣澳','Sunny Bay'],['DIS','迪士尼','Disneyland Resort']
          ]
        }
      ];

      const MTR_STATION_NAMES = new Map();
      for (const ln of MTR_LINES) {
        for (const [code, tc, en] of ln.stations) {
          if (!MTR_STATION_NAMES.has(code)) MTR_STATION_NAMES.set(code, { tc, en });
        }
      }

      // =========================================================================
      // APPLICATION STATE
      // =========================================================================
      const state = {
        lang: 'tc',
        darkMode: false,
        activeTab: CURRENT_PAGE, // 'search' | 'bookmarks'
        operatorFilter: 'ALL', // 'ALL' | 'KMB' | 'CTB' | 'GMB'
        gmbRegion: 'ALL', // 'ALL' | 'HKI' | 'KLN' | 'NT'
        bmOpFilter: 'ALL', // 'ALL' | 'KMB' | 'CTB' | 'GMB' | 'MTR'
        bmRegionFilter: 'ALL', // 'ALL' | 'HKI' | 'KLN' | 'NT'
        bmGroupMode: 'custom', // 'custom' | 'region' | 'op'
        nearbyCenter: { lat: 22.3193, lng: 114.1694 },
        nearbyRadius: 300, // 100 | 300 | 1000
        nearbyOpFilter: 'ALL', // 'ALL' | 'KMB' | 'CTB' | 'GMB' | 'MTR'
        nearbyViewMode: 'distance', // 'distance' | 'type' | 'district'
        nearbyDistrictFilter: 'ALL', // 'ALL' | HK 18 district code
        nearbyDedupRoutes: true,
        nearbyStopsCatalog: [], // [{ id, op, nameTc, nameEn, lat, lng, routes: [{ route, op, bound, mtrLine }] }]
        nearbyLastResults: [],
        nearbySelectedStopId: null,
        savedPlaces: [], // [{ id, name, lat, lng }]
        pendingFocusStop: null,
        hkbusStopCoordsMap: new Map(), // stopId -> { lat, lng }
        stopRoutesIndex: new Map(),
        plannerRoutes: [],
        hkServiceDayMap: {},
        hkHolidaysSet: new Set(), // [{ op, route, bound, serviceType, destTc, destEn, origTc, origEn, fares, stops: [{ stopId, nameTc, nameEn, lat, lng }] }] // stopId -> [{ op, route, bound, serviceType, destTc, destEn, origTc, origEn, fare, stopId, stopSeq, nameTc, nameEn, lat, lng }]
        activeRouteMeta: null, // { gtfsId, primaryBound, op, route }
        routeWaypointsCache: new Map(), // "gtfsId-bound" -> GeoJSON | null
        routeMapCollapsed: false,
        routeMapExpanded: false,
        routeMapSelectedSeq: null,
        mtrDirection: 'UP', // 'UP' | 'DOWN'
        mtrWaypointsCache: new Map(), // lineCode -> GeoJSON | null
        mtrMapCollapsed: false,
        mtrMapExpanded: false,
        mtrMapSelectedSta: null,
        searchQuery: '',
        stopFilterQuery: '',
        displayLimit: 60,
        autoRefresh: true,
        countdown: 30,
        demoMode: false,
        apiFailedCount: 0,
        isLoadingRoutes: true,

        // Route indices
        routes: [], // unified list
        kmbStopsMap: new Map(), // stopId -> { nameTc, nameEn, lat, lng }
        ctbStopsMap: new Map(), // stopId -> { nameTc, nameEn, lat, lng }
        gmbStopCoordsMap: new Map(), // stopId -> { lat, lng }
        gmbRouteDetailCache: new Map(), // "REGION|CODE" -> variants array
        fareIndex: new Map(), // "OP|ROUTE" -> array of hkbus routeList entries
        jointStopPairs: new Map(), // "OP|ROUTE|BOUND|STOPID" -> { partnerOp, partnerStopId, partnerBound, route }
        jointRoutesSet: new Set(), // Set of route codes jointly operated by KMB & CTB (e.g. "116")
        fareDbStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'failed' 

        // Active route detail state
        selectedRoute: null,
        selectedDirections: [], // list of switchable direction/variant options
        activeDirectionIdx: 0,
        activeStops: [], // [{ seq, stopId, nameTc, nameEn, stopSeq }]
        expandedStops: new Set(), // stopKey strings
        stopEtas: new Map(), // stopKey -> { loading, error, enabled, items: [], updatedAt }
        vehiclePositions: new Map(), // stop.seq -> { status: 'at' | 'approaching', mins: number }
        isLoadingStops: false,

        // Bookmarks
        bookmarks: [],
        bookmarkEtas: new Map(), // bookmark.id -> { loading, error, enabled, items: [], updatedAt }

        // MTR Heavy Rail State
        mtrSearchQuery: '',
        selectedMtrLine: null, // line code e.g. 'TWL'
        expandedMtrStations: new Set(), // "LINE-STA"
        mtrSchedules: new Map(), // "LINE-STA" -> { loading, error, isdelay, up: [], down: [], updatedAt }
      };

      let refreshTimerId = null;
      let clockTimerId = null;
      let routeLoadSeq = 0;

      // =========================================================================
      // SAFE STORAGE & FETCH HELPERS
      // =========================================================================
      const WINDOW_NAME_PREFIX = '__HK_TRANSIT_STORE__:';
      const IDB_NAME = 'hk_transit_eta_idb_v1';
      const IDB_STORE = 'kv';
      let isLocalStorageHealthy = false;
      const memoryFallbackStore = new Map();

      function detectLocalStorageHealth() {
        try {
          const testKey = '__hk_transit_probe__';
          localStorage.setItem(testKey, '1');
          const ok = localStorage.getItem(testKey) === '1';
          localStorage.removeItem(testKey);
          isLocalStorageHealthy = ok;
        } catch (e) {
          isLocalStorageHealthy = false;
        }
        return isLocalStorageHealthy;
      }

      function readWindowNameStore() {
        try {
          if (typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PREFIX)) {
            const parsed = JSON.parse(window.name.slice(WINDOW_NAME_PREFIX.length));
            if (parsed && typeof parsed === 'object') return parsed;
          }
        } catch (e) { /* ignore */ }
        return {};
      }

      function writeWindowNameStore(key, value) {
        try {
          const obj = readWindowNameStore();
          obj[key] = value;
          const serialized = WINDOW_NAME_PREFIX + JSON.stringify(obj);
          if (serialized.length < 512000) {
            window.name = serialized;
          }
        } catch (e) { /* ignore */ }
      }

      function openTransitIdb() {
        return new Promise((resolve) => {
          try {
            if (!window.indexedDB) return resolve(null);
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains(IDB_STORE)) {
                db.createObjectStore(IDB_STORE);
              }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
          } catch (e) {
            resolve(null);
          }
        });
      }

      async function idbSet(key, value) {
        try {
          const db = await openTransitIdb();
          if (!db) return;
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(value, key);
        } catch (e) { /* ignore */ }
      }

      async function idbGet(key) {
        try {
          const db = await openTransitIdb();
          if (!db) return undefined;
          return await new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(undefined);
          });
        } catch (e) {
          return undefined;
        }
      }

      function safeGetStorage(key, fallback) {
        // 1. Try localStorage
        try {
          const val = localStorage.getItem(key);
          if (val !== null) return JSON.parse(val);
        } catch (e) { /* blocked in Google Sites / sandbox */ }
        // 2. Try sessionStorage
        try {
          const sval = sessionStorage.getItem(key);
          if (sval !== null) return JSON.parse(sval);
        } catch (e) { /* ignore */ }
        // 3. Try window.name (survives reloads inside strict iframes)
        const wn = readWindowNameStore();
        if (Object.prototype.hasOwnProperty.call(wn, key)) {
          return wn[key];
        }
        // 4. In-memory fallback
        if (memoryFallbackStore.has(key)) {
          return memoryFallbackStore.get(key);
        }
        return fallback;
      }

      function safeSetStorage(key, value) {
        memoryFallbackStore.set(key, value);
        const raw = JSON.stringify(value);
        try { localStorage.setItem(key, raw); } catch (e) { /* ignore */ }
        try { sessionStorage.setItem(key, raw); } catch (e) { /* ignore */ }
        writeWindowNameStore(key, value);
        idbSet(key, value);
      }

      async function hydrateFromIndexedDb() {
        try {
          const [idbBm, idbPlaces, idbLastNearby] = await Promise.all([
            idbGet(STORAGE_KEYS.BOOKMARKS),
            idbGet(STORAGE_KEYS.SAVED_PLACES),
            idbGet(STORAGE_KEYS.LAST_NEARBY_CENTER)
          ]);
          let changed = false;
          if (idbLastNearby && Number.isFinite(Number(idbLastNearby.lat)) && Number.isFinite(Number(idbLastNearby.lng))) {
            const cur = state.nearbyCenter;
            if (Math.abs(cur.lat - 22.3193) < 0.0001 && Math.abs(cur.lng - 114.1694) < 0.0001) {
              state.nearbyCenter = { lat: Number(idbLastNearby.lat), lng: Number(idbLastNearby.lng) };
              if (state.activeTab === 'nearby') renderNearbyView();
            }
          }
          if (Array.isArray(idbBm) && idbBm.length > 0 && state.bookmarks.length === 0) {
            state.bookmarks = idbBm;
            changed = true;
          }
          if (Array.isArray(idbPlaces) && idbPlaces.length > 0 && state.savedPlaces.length === 0) {
            state.savedPlaces = idbPlaces;
            changed = true;
          }
          if (changed) {
            updateBookmarkBadge();
            renderSavedPlacesBar();
            if (state.activeTab === 'bookmarks') renderBookmarksView();
          }
        } catch (e) { /* ignore */ }
      }

      async function fetchJson(url, timeoutMs = 12000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(url, { signal: controller.signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return await res.json();
        } finally {
          clearTimeout(timer);
        }
      }

      function t(key, ...args) {
        const dict = I18N[state.lang] || I18N.tc;
        const val = dict[key];
        return typeof val === 'function' ? val(...args) : (val || key);
      }

      function escHtml(str) {
        return String(str ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function showToast(msg) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'pointer-events-auto px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg animate-fade-in flex items-center gap-2';
        el.textContent = msg;
        container.appendChild(el);
        setTimeout(() => {
          el.style.opacity = '0';
          el.style.transition = 'opacity 0.25s ease';
          setTimeout(() => el.remove(), 260);
        }, 2200);
      }

      // =========================================================================
      // OPERATOR STYLING & FORMATTING HELPERS
      // =========================================================================
      function getOpBadgeHtml(op, region, lineColor, lineLabel) {
        if (op === 'MTR') {
          const bg = lineColor || '#4F46E5';
          const lbl = lineLabel || (state.lang === 'tc' ? '港鐵' : 'MTR');
          return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold text-white tracking-wide" style="background-color:${escHtml(bg)}">${escHtml(lbl)}</span>`;
        }
        if (op === 'KMB') {
          return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-600 text-white tracking-wide">${state.lang === 'tc' ? '九巴' : 'KMB'}</span>`;
        }
        if (op === 'CTB') {
          return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-400 text-slate-900 tracking-wide">${state.lang === 'tc' ? '城巴' : 'CTB'}</span>`;
        }
        const regionNames = {
          HKI: state.lang === 'tc' ? '港島小巴' : 'GMB HKI',
          KLN: state.lang === 'tc' ? '九龍小巴' : 'GMB KLN',
          NT: state.lang === 'tc' ? '新界小巴' : 'GMB NT',
        };
        return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-600 text-white tracking-wide">${regionNames[region] || (state.lang === 'tc' ? '專線小巴' : 'GMB')}</span>`;
      }

      function formatClockTime(isoStr) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
      }

      function computeDiffMinutes(isoStr, fallbackDiff) {
        if (typeof fallbackDiff === 'number' && !Number.isNaN(fallbackDiff)) {
          return Math.max(0, Math.round(fallbackDiff));
        }
        if (!isoStr) return null;
        const target = new Date(isoStr).getTime();
        if (Number.isNaN(target)) return null;
        const diffMs = target - Date.now();
        return Math.max(0, Math.round(diffMs / 60000));
      }

      function computeDiffSeconds(isoStr, fallbackDiffMin) {
        if (isoStr) {
          const target = new Date(isoStr).getTime();
          if (!Number.isNaN(target)) {
            return Math.max(0, Math.round((target - Date.now()) / 1000));
          }
        }
        if (typeof fallbackDiffMin === 'number' && !Number.isNaN(fallbackDiffMin)) {
          return Math.max(0, Math.round(fallbackDiffMin * 60));
        }
        return null;
      }

      function formatEtaItem(item) {
        const mins = computeDiffMinutes(item.eta, item.diff);
        const clock = formatClockTime(item.eta);
        const remark = state.lang === 'tc' ? (item.rmkTc || item.rmkEn || '') : (item.rmkEn || item.rmkTc || '');
        if (mins === null) {
          return {
            primary: remark || t('noEta'),
            secondary: '',
            remark: '',
            isArriving: false,
            isUnavailable: true,
          };
        }
        const isArriving = mins <= 1;
        return {
          primary: mins <= 0 ? t('arriving') : `${mins}${t('minUnit')}`,
          secondary: clock,
          remark,
          isArriving,
          isUnavailable: false,
        };
      }

      const HK_REGION_KEYWORDS = {
        HKI: [
          '中環', '金鐘', '灣仔', '銅鑼灣', '天后', '炮台山', '北角', '鰂魚涌', '太古', '西灣河',
          '筲箕灣', '杏花邨', '柴灣', '小西灣', '堅尼地城', '西營盤', '上環', '香港仔', '鴨脷洲',
          '華富', '華貴', '數碼港', '薄扶林', '山頂', '赤柱', '淺水灣', '石澳', '跑馬地', '港澳碼頭',
          '摩星嶺', '黃竹坑', '海怡半島', '利東', '香港站', '摩頓台', '寶馬山', '渣甸山', '置富',
          '田灣', '石排灣', '會展', '勵德', '南區', '海洋公園', 'CENTRAL (FERRY', 'CENTRAL (EXCHANGE', 'CENTRAL (MACAU', 'CENTRAL (MACAO', 'CENTRAL (STAR', 'CENTRAL (TAMAR', 'CENTRAL (HONG KONG', 'CENTRAL STATION', 'ADMIRALTY', 'WAN CHAI',
          'CAUSEWAY BAY', 'NORTH POINT', 'QUARRY BAY', 'SAI WAN HO', 'SHAU KEI WAN', 'CHAI WAN',
          'SIU SAI WAN', 'KENNEDY TOWN', 'ABERDEEN', 'AP LEI CHAU', 'CYBERPORT', 'STANLEY', 'THE PEAK',
          'HAPPY VALLEY', 'WONG CHUK HANG', 'SOUTH HORIZONS', 'POK FU LAM', 'SHEUNG WAN', 'TIN HAU'
        ],
        KLN: [
          '旺角', '深水埗', '長沙灣', '荔枝角', '美孚', '石硤尾', '太子', '油麻地', '佐敦', '尖沙咀',
          '紅磡', '土瓜灣', '何文田', '九龍城', '九龍塘', '樂富', '黃大仙', '鑽石山', '慈雲山', '新蒲崗',
          '彩虹', '九龍灣', '牛頭角', '觀塘', '藍田', '油塘', '秀茂坪', '順天', '順利', '安達', '安泰',
          '寶達', '麗晶', '啟業', '啟德', '奧運', '大角咀', '九龍站', '西九龍', '又一城', '蘇屋', '明愛醫院',
          '伊利沙伯', '廣華', '聯合醫院', '樂華', '竹園', '橫頭磡', '坪石', '彩雲', '鯉魚門', '海麗',
          '白田', '南昌', '愛民', '麗閣', '澤安', 'MONG KOK', 'SHAM SHUI PO', 'CHEUNG SHA WAN',
          'LAI CHI KOK', 'MEI FOO', 'TSIM SHA TSUI', 'HUNG HOM', 'TO KWA WAN', 'HO MAN TIN',
          'KOWLOON', 'WONG TAI SIN', 'DIAMOND HILL', 'TSZ WAN SHAN', 'CHOI HUNG', 'NGAU TAU KOK',
          'KWUN TONG', 'LAM TIN', 'YAU TONG', 'SAU MAU PING', 'KAI TAK', 'OLYMPIC', 'TAI KOK TSUI',
          'JORDAN', 'YAU MA TEI', 'PRINCE EDWARD', 'SHEK KIP MEI', 'LOK WAH', 'SO UK', 'CARITAS'
        ],
        NT: [
          '荃灣', '葵涌', '葵芳', '葵興', '葵盛', '青衣', '屯門', '元朗', '天水圍', '上水', '粉嶺',
          '大埔', '沙田', '大圍', '火炭', '馬鞍山', '西貢', '將軍澳', '坑口', '寶琳', '調景嶺', '康城',
          '尚德', '清水灣', '科大', '東涌', '機場', '港珠澳', '迪士尼', '落馬洲', '香園圍', '深圳灣',
          '流浮山', '錦田', '八鄉', '青龍頭', '深井', '馬灣', '欣澳', '大欖', '皇后山', '烏溪沙',
          '耀安', '頌安', '顯徑', '水泉澳', '博康', '禾輋', '瀝源', '愉翠', '威爾斯', '瑪嘉烈',
          '仁濟', '屯門醫院', '北區醫院', '那打素', '大嶼山', '赤鱲角', '口岸', '安蔭', '石籬', '梨木樹',
          'TSUEN WAN', 'KWAI CHUNG', 'KWAI FONG', 'KWAI HING', 'KWAI SHING', 'TSING YI', 'TUEN MUN',
          'YUEN LONG', 'TIN SHUI WAI', 'SHEUNG SHUI', 'FANLING', 'TAI PO', 'SHA TIN', 'TAI WAI',
          'FO TAN', 'MA ON SHAN', 'SAI KUNG', 'TSEUNG KWAN O', 'HANG HAU', 'PO LAM', 'TUNG CHUNG',
          'AIRPORT', 'DISNEYLAND', 'LOK MA CHAU', 'LANTAU', 'SHAM TSENG', 'MA WAN', 'HKUST'
        ]
      };

      function inferRegions(obj) {
        if (obj.op === 'GMB' && obj.region && ['HKI', 'KLN', 'NT'].includes(obj.region)) {
          return [obj.region];
        }
        const tcText = `${obj.origTc || ''} ${obj.destTc || ''} ${obj.stopNameTc || ''}`.trim();
        const enText = `${(obj.origEn || '').toUpperCase()} ${(obj.destEn || '').toUpperCase()} ${(obj.stopNameEn || '').toUpperCase()}`.trim();
        const found = [];
        for (const reg of ['KLN', 'HKI', 'NT']) {
          const hitTc = tcText && HK_REGION_KEYWORDS[reg].some(kw => /[\u4e00-\u9fff]/.test(kw) && tcText.includes(kw));
          const hitEn = !tcText && enText && HK_REGION_KEYWORDS[reg].some(kw => !/[\u4e00-\u9fff]/.test(kw) && enText.includes(kw));
          if (hitTc || hitEn) {
            found.push(reg);
          }
        }
        if (found.length === 0 && enText) {
          for (const reg of ['KLN', 'HKI', 'NT']) {
            if (HK_REGION_KEYWORDS[reg].some(kw => !/[\u4e00-\u9fff]/.test(kw) && enText.includes(kw))) {
              found.push(reg);
            }
          }
        }
        const rNum = String(obj.route || '').toUpperCase();
        if (/^[N]?[1369]\d{2}/.test(rNum) && !found.includes('HKI')) {
          found.push('HKI');
        }
        if (/^[AES]\d+/.test(rNum) && !found.includes('NT')) {
          found.push('NT');
        }
        if (found.length === 0) {
          return obj.op === 'CTB' ? ['HKI'] : ['KLN'];
        }
        return found;
      }

      function getRegionLabel(reg) {
        if (reg === 'HKI') return t('regionHKI');
        if (reg === 'KLN') return t('regionKLN');
        if (reg === 'NT') return t('regionNT');
        return reg;
      }

      function getRegionBadgeHtml(regions) {
        const primary = Array.isArray(regions) && regions.length > 0 ? regions[0] : null;
        if (!primary) return '';
        const cls = primary === 'HKI'
          ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
          : (primary === 'KLN'
            ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300'
            : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300');
        return `<span class="px-1.5 py-0.2 rounded text-[10px] font-semibold ${cls}">${escHtml(getRegionLabel(primary))}</span>`;
      }

      function naturalRouteSort(a, b) {
        const ra = a.route;
        const rb = b.route;
        const na = parseInt(ra.replace(/^\D+/, ''), 10) || 0;
        const nb = parseInt(rb.replace(/^\D+/, ''), 10) || 0;
        const pa = ra.match(/^[A-Z]+/)?.[0] || '';
        const pb = rb.match(/^[A-Z]+/)?.[0] || '';
        if (pa !== pb) return pa.localeCompare(pb);
        if (na !== nb) return na - nb;
        return ra.localeCompare(rb);
      }

      // =========================================================================
      // FARE DATABASE LOADING & PER-STOP FARE MATCHING (DATA.GOV.HK via hkbus)
      // =========================================================================
      function applyLoadedFareDatabase(data) {
        const routeList = data?.routeList;
        if (!routeList || typeof routeList !== 'object') return false;

        const idx = new Map();
        const jPairs = new Map();
        const jRoutes = new Set();
        for (const entry of Object.values(routeList)) {
          if (!entry || !entry.route || !Array.isArray(entry.co)) continue;
          const rCode = String(entry.route).toUpperCase();
          const cosLower = entry.co.map(c => String(c).toLowerCase());
          const hasKmb = cosLower.includes('kmb');
          const ctbKey = cosLower.includes('ctb') ? 'ctb' : (cosLower.includes('nwfb') ? 'nwfb' : null);

          if (hasKmb && ctbKey && entry.stops) {
            jRoutes.add(rCode);
            const kmbStops = Array.isArray(entry.stops.kmb) ? entry.stops.kmb : [];
            const ctbStops = Array.isArray(entry.stops[ctbKey]) ? entry.stops[ctbKey] : [];
            const kmbBound = entry.bound?.kmb || 'O';
            const ctbBound = entry.bound?.[ctbKey] || 'O';
            const pairLen = Math.min(kmbStops.length, ctbStops.length);
            for (let i = 0; i < pairLen; i++) {
              const ks = String(kmbStops[i]);
              const cs = String(ctbStops[i]);
              if (ks && cs) {
                jPairs.set(`KMB|${rCode}|${kmbBound}|${ks}`, { partnerOp: 'CTB', partnerStopId: cs, partnerBound: ctbBound, route: rCode });
                jPairs.set(`CTB|${rCode}|${ctbBound}|${cs}`, { partnerOp: 'KMB', partnerStopId: ks, partnerBound: kmbBound, route: rCode });
                if (!jPairs.has(`KMB|${rCode}|*|${ks}`)) {
                  jPairs.set(`KMB|${rCode}|*|${ks}`, { partnerOp: 'CTB', partnerStopId: cs, partnerBound: ctbBound, route: rCode });
                }
                if (!jPairs.has(`CTB|${rCode}|*|${cs}`)) {
                  jPairs.set(`CTB|${rCode}|*|${cs}`, { partnerOp: 'KMB', partnerStopId: ks, partnerBound: kmbBound, route: rCode });
                }
              }
            }
          }

          for (const rawCo of entry.co) {
            const op = String(rawCo).toUpperCase();
            if (op !== 'KMB' && op !== 'CTB' && op !== 'GMB') continue;
            const key = `${op}|${rCode}`;
            if (!idx.has(key)) idx.set(key, []);
            idx.get(key).push(entry);
          }
        }

        state.fareIndex = idx;
        state.jointStopPairs = jPairs;
        state.jointRoutesSet = jRoutes;
        try {
          buildNearbyCatalogFromHkbus(data);
        } catch (err) {
          console.error('buildNearbyCatalogFromHkbus error:', err);
          if (state.nearbyStopsCatalog.length === 0) buildNearbyFallbackCatalog();
        }
        state.fareDbStatus = 'ready';
        updateFareStatusUi();

        // Re-apply fares & route map to currently open route if any
        if (state.selectedRoute) {
          renderRouteDetailHeader();
        }
        if (state.activeTab === 'bookmarks') {
          renderBookmarksView();
        }
        if (state.selectedRoute && state.activeStops.length > 0) {
          applyFaresToActiveStops();
          renderRouteDetailHeader();
          renderStopsList();
          renderRouteMap(routeLoadSeq, true);
        }
        // Auto-refresh Stop Other Routes modal if user already clicked ⓘ while loading
        const srModal = document.getElementById('stop-routes-modal');
        if (srModal && !srModal.classList.contains('hidden') && stopRoutesModalStop && mtrInterchangeModalItems.length === 0) {
          openStopRoutesModal(stopRoutesModalStop);
        }
        if (state.activeTab === 'nearby') {
          renderNearbyView();
        }
        return true;
      }

      async function loadFareDatabase(forceNetwork = false) {
        if (state.demoMode || state.fareDbStatus === 'loading') return;
        if (!forceNetwork && state.fareDbStatus === 'ready') return;
        state.fareDbStatus = 'loading';
        updateFareStatusUi();

        // 1. Try instant IndexedDB cache first (12h TTL) so mobile loads fares & stop info immediately
        let usedCache = false;
        if (!forceNetwork) {
          try {
            const cached = await idbGet(STORAGE_KEYS.FARE_DB_CACHE);
            if (cached && cached.data && cached.ts) {
              const ageMs = Date.now() - Number(cached.ts);
              if (applyLoadedFareDatabase(cached.data)) {
                usedCache = true;
                if (ageMs < 12 * 3600 * 1000) return; // Fresh enough
              }
            }
          } catch (e) {}
        }

        // 2. Fetch fresh routeFareList.min.json (primary + fallback)
        let data = null;
        try {
          data = await fetchJson(API.FARE_DB_PRIMARY, 35000);
        } catch (e1) {
          try {
            data = await fetchJson(API.FARE_DB_FALLBACK, 35000);
          } catch (e2) {
            if (!usedCache) {
              state.fareDbStatus = 'failed';
              updateFareStatusUi();
              if (state.nearbyStopsCatalog.length === 0) buildNearbyFallbackCatalog();
              if (state.activeTab === 'nearby') renderNearbyView();
            }
            return;
          }
        }

        if (applyLoadedFareDatabase(data)) {
          try { idbSet(STORAGE_KEYS.FARE_DB_CACHE, { ts: Date.now(), data }); } catch (e) {}
        } else if (!usedCache) {
          state.fareDbStatus = 'failed';
          updateFareStatusUi();
        }
      }

      function updateFareStatusUi() {
        const el = document.getElementById('fare-source-badge');
        if (!el) return;
        if (state.fareDbStatus === 'loading') {
          el.textContent = t('fareLoading');
          el.classList.remove('hidden');
        } else {
          el.classList.add('hidden');
        }
      }

      function formatFareVal(val) {
        if (val === null || val === undefined || val === '') return null;
        const num = parseFloat(String(val));
        if (Number.isNaN(num) || num < 0) return null;
        return `$${num.toFixed(1)}`;
      }

      function applyFaresToActiveStops() {
        const dir = state.selectedDirections[state.activeDirectionIdx];
        if (!dir || state.activeStops.length === 0) return;

        if (state.demoMode) {
          // Demo stops already carry fare fields; fill fallback if missing
          state.activeStops.forEach((s, i) => {
            if (s.fare === undefined) {
              s.fare = i === state.activeStops.length - 1 ? null : (i < 2 ? '6.8' : '5.2');
            }
          });
          return;
        }

        const key = `${dir.op}|${String(dir.route).toUpperCase()}`;
        const candidates = state.fareIndex.get(key);
        if (!candidates || candidates.length === 0) return;

        const coLower = dir.op.toLowerCase();
        const activeStopIds = new Set(state.activeStops.map(s => String(s.stopId)));

        // Score each candidate routeList entry to find the exact matching direction & variant
        let bestEntry = null;
        let bestScore = -1;

        for (const entry of candidates) {
          let score = 0;
          const entryStops = entry.stops?.[coLower] || [];
          let overlap = 0;
          for (const sid of entryStops) {
            if (activeStopIds.has(String(sid))) overlap++;
          }
          score += overlap * 10;

          if (dir.bound && entry.bound?.[coLower]) {
            if (entry.bound[coLower] === dir.bound) score += 25;
            else if (entry.bound[coLower].includes(dir.bound)) score += 10;
          }
          if (dir.serviceType && entry.serviceType && String(entry.serviceType) === String(dir.serviceType)) {
            score += 15;
          }
          if (dir.destTc && entry.dest?.zh && (entry.dest.zh.includes(dir.destTc) || dir.destTc.includes(entry.dest.zh))) {
            score += 20;
          }
          if (entryStops.length === state.activeStops.length) {
            score += 8;
          }

          if (score > bestScore) {
            bestScore = score;
            bestEntry = entry;
          }
        }

        if (bestEntry) {
          const primaryCo = Array.isArray(bestEntry.co) && bestEntry.co.length > 0 ? bestEntry.co[0] : coLower;
          const rawBound = bestEntry.bound?.[primaryCo] || bestEntry.bound?.[coLower] || dir.bound || 'O';
          state.activeRouteMeta = {
            gtfsId: bestEntry.gtfsId ? String(bestEntry.gtfsId) : null,
            primaryBound: String(rawBound).toUpperCase(),
            op: dir.op,
            route: dir.route,
          };
          const fallbackStops = bestEntry.stops?.[coLower] || [];
          state.activeStops.forEach((stop, i) => {
            if (!Number.isFinite(stop.lat) || !Number.isFinite(stop.lng)) {
              const c = state.hkbusStopCoordsMap.get(String(stop.stopId))
                || (fallbackStops[i] ? state.hkbusStopCoordsMap.get(String(fallbackStops[i])) : null);
              if (c) {
                stop.lat = c.lat;
                stop.lng = c.lng;
              }
            }
          });
        }

        if (!bestEntry || !Array.isArray(bestEntry.fares) || bestEntry.fares.length === 0) return;

        const entryStops = bestEntry.stops?.[coLower] || [];
        const stopIdToIdx = new Map();
        entryStops.forEach((sid, idx) => {
          if (!stopIdToIdx.has(String(sid))) stopIdToIdx.set(String(sid), idx);
        });

        const fares = bestEntry.fares;
        const faresHol = Array.isArray(bestEntry.faresHoliday) ? bestEntry.faresHoliday : null;

        state.activeStops.forEach((stop, idx) => {
          const isLast = idx === state.activeStops.length - 1;
          let fIdx = stopIdToIdx.has(String(stop.stopId)) ? stopIdToIdx.get(String(stop.stopId)) : idx;
          if (fIdx >= fares.length) fIdx = isLast ? -1 : fares.length - 1;

          const rawFare = fIdx >= 0 ? fares[fIdx] : null;
          const rawHol = (fIdx >= 0 && faresHol && fIdx < faresHol.length) ? faresHol[fIdx] : null;

          stop.fare = (rawFare !== null && rawFare !== undefined && rawFare !== '') ? String(rawFare) : null;
          stop.fareHoliday = (rawHol !== null && rawHol !== undefined && rawHol !== '' && String(rawHol) !== stop.fare) ? String(rawHol) : null;
        });
      }

      // =========================================================================
      // LIVE DATA LOADING (KMB, CTB, GMB)
      // =========================================================================
      async function loadAllRoutes() {
        state.isLoadingRoutes = true;
        state.apiFailedCount = 0;
        renderRouteList();
        updateStatusBanner();
        if (CURRENT_PAGE === 'search') {
          let pendingJump = null;
          try {
            const raw = sessionStorage.getItem('hk_transit_pending_jump');
            if (raw) {
              pendingJump = JSON.parse(raw);
              sessionStorage.removeItem('hk_transit_pending_jump');
            }
          } catch (_) {}
          if (!pendingJump) {
            const sp = new URLSearchParams(window.location.search);
            if (sp.get('route')) {
              pendingJump = { op: sp.get('op') || '', route: sp.get('route'), bound: sp.get('bound') || '' };
            }
          }
          if (pendingJump && pendingJump.route) {
            const rUp = String(pendingJump.route).toUpperCase();
            let target = null;
            if (pendingJump.op === 'GMB') {
              target = state.routes.find(r => r.op === 'GMB' && String(r.route).toUpperCase() === rUp && (!pendingJump.region || r.region === pendingJump.region))
                || state.routes.find(r => r.op === 'GMB' && String(r.route).toUpperCase() === rUp) || null;
            } else if (pendingJump.op) {
              const opM = state.routes.filter(r => r.op === pendingJump.op && String(r.route).toUpperCase() === rUp);
              target = opM.find(r => (!pendingJump.bound || r.bound === pendingJump.bound) && (!pendingJump.serviceType || String(r.serviceType || '1') === String(pendingJump.serviceType)))
                || opM.find(r => pendingJump.bound && r.bound === pendingJump.bound)
                || opM[0]
                || state.routes.find(r => String(r.route).toUpperCase() === rUp) || null;
            } else {
              target = state.routes.find(r => String(r.route).toUpperCase() === rUp) || null;
            }
            if (pendingJump.focusStop) state.pendingFocusStop = pendingJump.focusStop;
            if (target) {
              selectRoute(target);
            } else {
              state.pendingFocusStop = null;
              const inp = document.getElementById('search-input');
              if (inp) { inp.value = pendingJump.route; state.searchQuery = pendingJump.route; renderRouteList(); }
            }
          }
        }

        if (state.demoMode) {
          state.routes = DEMO_ROUTES.map(r => ({ ...r, regions: inferRegions(r) }));
          state.isLoadingRoutes = false;
          renderRouteList();
          updateStatusBanner();
          return;
        }

        const results = await Promise.allSettled([
          fetchJson(API.KMB_ROUTES),
          fetchJson(API.CTB_ROUTES),
          fetchJson(API.GMB_ROUTES),
          fetchJson(API.KMB_STOPS),
        ]);

        const unified = [];
        let failures = 0;

        // 1. KMB Routes
        if (results[0].status === 'fulfilled' && Array.isArray(results[0].value?.data)) {
          for (const r of results[0].value.data) {
            unified.push({
              key: `KMB|${r.route}|${r.bound}|${r.service_type}`,
              op: 'KMB',
              route: String(r.route || ''),
              bound: r.bound === 'I' ? 'I' : 'O',
              serviceType: String(r.service_type || '1'),
              origTc: r.orig_tc || '',
              origEn: r.orig_en || '',
              destTc: r.dest_tc || '',
              destEn: r.dest_en || '',
            });
          }
        } else {
          failures++;
        }

        // 2. CTB Routes (each CTB route entry has orig & dest; we create O and I directions)
        if (results[1].status === 'fulfilled' && Array.isArray(results[1].value?.data)) {
          for (const r of results[1].value.data) {
            unified.push({
              key: `CTB|${r.route}|O|1`,
              op: 'CTB',
              route: String(r.route || ''),
              bound: 'O',
              serviceType: '1',
              origTc: r.orig_tc || '',
              origEn: r.orig_en || '',
              destTc: r.dest_tc || '',
              destEn: r.dest_en || '',
            });
            unified.push({
              key: `CTB|${r.route}|I|1`,
              op: 'CTB',
              route: String(r.route || ''),
              bound: 'I',
              serviceType: '1',
              origTc: r.dest_tc || '',
              origEn: r.dest_en || '',
              destTc: r.orig_tc || '',
              destEn: r.orig_en || '',
            });
          }
        } else {
          failures++;
        }

        // 3. GMB Routes
        if (results[2].status === 'fulfilled' && results[2].value?.data?.routes) {
          const regionRoutes = results[2].value.data.routes;
          for (const region of ['HKI', 'KLN', 'NT']) {
            const list = regionRoutes[region] || [];
            for (const code of list) {
              unified.push({
                key: `GMB|${region}|${code}`,
                op: 'GMB',
                route: String(code),
                region,
                origTc: '',
                origEn: '',
                destTc: '',
                destEn: '',
              });
            }
          }
        } else {
          failures++;
        }

        // 4. KMB Stop Directory Cache
        if (results[3].status === 'fulfilled' && Array.isArray(results[3].value?.data)) {
          for (const s of results[3].value.data) {
            const lat = parseFloat(s.lat);
            const lng = parseFloat(s.long);
            state.kmbStopsMap.set(String(s.stop), {
              nameTc: s.name_tc || s.name_en || s.stop,
              nameEn: s.name_en || s.name_tc || s.stop,
              lat: Number.isFinite(lat) ? lat : null,
              lng: Number.isFinite(lng) ? lng : null,
            });
          }
        }

        unified.forEach(r => { r.regions = inferRegions(r); });
        unified.sort(naturalRouteSort);
        state.routes = unified;
        if (state.fareDbStatus !== 'ready') {
          const normTerm = s => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s\-・·]/g, '').toLowerCase();
          const kmbByCode = new Map();
          for (const r of unified) {
            if (r.op !== 'KMB') continue;
            const code = String(r.route).toUpperCase();
            if (!kmbByCode.has(code)) kmbByCode.set(code, []);
            kmbByCode.get(code).push(r);
          }
          for (const r of unified) {
            if (r.op !== 'CTB') continue;
            const code = String(r.route).toUpperCase();
            const kList = kmbByCode.get(code);
            if (!kList) continue;
            const cDest = normTerm(r.destTc || r.destEn);
            const cOrig = normTerm(r.origTc || r.origEn);
            const hasMatchingTermini = kList.some(kr => {
              const kDest = normTerm(kr.destTc || kr.destEn);
              const kOrig = normTerm(kr.origTc || kr.origEn);
              const dMatch = cDest && kDest && (cDest === kDest || cDest.includes(kDest) || kDest.includes(cDest));
              const oMatch = cOrig && kOrig && (cOrig === kOrig || cOrig.includes(kOrig) || kOrig.includes(cOrig));
              return dMatch && oMatch;
            });
            if (hasMatchingTermini) state.jointRoutesSet.add(code);
          }
        }
        state.apiFailedCount = failures;
        state.isLoadingRoutes = false;

        renderRouteList();
        updateStatusBanner();
        if (state.nearbyStopsCatalog.length === 0) {
          buildNearbyFallbackCatalog();
          if (state.activeTab === 'nearby') renderNearbyView();
        }
        loadFareDatabase();
        if (state.activeTab === 'bookmarks' && state.bookmarks.length > 0) {
          refreshAllBookmarkEtas();
        }
      }

      // =========================================================================
      // ROUTE SELECTION & STOP LOADING
      // =========================================================================
      async function selectRoute(routeObj) {
        const mySeq = ++routeLoadSeq;
        state.selectedRoute = routeObj;
        state.stopFilterQuery = '';
        const stopFilterEl = document.getElementById('stop-filter-input');
        if (stopFilterEl) stopFilterEl.value = '';
        state.expandedStops.clear();
        state.stopEtas.clear();
        state.vehiclePositions.clear();
        state.activeStops = [];
        state.isLoadingStops = true;

        // Show detail panel on mobile
        document.getElementById('route-detail-panel')?.classList.remove('hidden');
        document.getElementById('detail-empty-state')?.classList.add('hidden');
        document.getElementById('detail-content')?.classList.remove('hidden');
        if (window.innerWidth < 1024) {
          document.getElementById('search-list-panel')?.classList.add('hidden');
        }

        // Build direction options
        if (routeObj.op === 'KMB' || routeObj.op === 'CTB') {
          const siblings = state.routes.filter(r => r.op === routeObj.op && r.route === routeObj.route);
          state.selectedDirections = siblings.map(s => ({
            op: s.op,
            route: s.route,
            bound: s.bound,
            serviceType: s.serviceType,
            origTc: s.origTc,
            origEn: s.origEn,
            destTc: s.destTc,
            destEn: s.destEn,
            labelTc: `${s.bound === 'O' ? '去程' : '回程'} 往 ${s.destTc}${s.serviceType !== '1' ? ' (特別)' : ''}`,
            labelEn: `${s.bound === 'O' ? 'Out' : 'In'} → ${s.destEn}${s.serviceType !== '1' ? ' (Spec)' : ''}`,
          }));
          const foundIdx = siblings.findIndex(s => s.key === routeObj.key);
          state.activeDirectionIdx = foundIdx >= 0 ? foundIdx : 0;
          renderRouteDetailHeader();
          renderStopsList();
          await loadActiveDirectionStops(mySeq);
        } else if (routeObj.op === 'GMB') {
          state.selectedDirections = [];
          state.activeDirectionIdx = 0;
          renderRouteDetailHeader();
          renderStopsList();

          if (state.demoMode) {
            state.selectedDirections = [{
              op: 'GMB',
              route: routeObj.route,
              region: routeObj.region,
              routeId: 999001,
              routeSeq: 1,
              origTc: routeObj.origTc,
              origEn: routeObj.origEn,
              destTc: routeObj.destTc,
              destEn: routeObj.destEn,
              labelTc: `往 ${routeObj.destTc}`,
              labelEn: `To ${routeObj.destEn}`,
            }];
            renderRouteDetailHeader();
            await loadActiveDirectionStops(mySeq);
            return;
          }

          try {
            const cacheKey = `${routeObj.region}|${routeObj.route}`;
            let variants = state.gmbRouteDetailCache.get(cacheKey);
            if (!variants) {
              const json = await fetchJson(API.GMB_ROUTE_DETAIL(routeObj.region, routeObj.route));
              variants = Array.isArray(json?.data) ? json.data : [];
              state.gmbRouteDetailCache.set(cacheKey, variants);
            }
            if (mySeq !== routeLoadSeq) return;

            const dirs = [];
            for (const v of variants) {
              const descTc = v.description_tc || '';
              const descEn = v.description_en || '';
              for (const d of (v.directions || [])) {
                dirs.push({
                  op: 'GMB',
                  route: routeObj.route,
                  region: routeObj.region,
                  routeId: v.route_id,
                  routeSeq: d.route_seq,
                  origTc: d.orig_tc || '',
                  origEn: d.orig_en || '',
                  destTc: d.dest_tc || '',
                  destEn: d.dest_en || '',
                  descTc,
                  descEn,
                  labelTc: `往 ${d.dest_tc}${descTc && descTc !== '正常班次' ? ` (${descTc})` : ''}`,
                  labelEn: `To ${d.dest_en}${descEn && descEn !== 'Normal Route' ? ` (${descEn})` : ''}`,
                });
              }
            }
            state.selectedDirections = dirs;
            let initGmbDirIdx = 0;
            if (state.pendingFocusStop && state.pendingFocusStop.routeId) {
              const foundGmbIdx = dirs.findIndex(d =>
                String(d.routeId) === String(state.pendingFocusStop.routeId) &&
                (!state.pendingFocusStop.routeSeq || String(d.routeSeq) === String(state.pendingFocusStop.routeSeq))
              );
              if (foundGmbIdx >= 0) initGmbDirIdx = foundGmbIdx;
            }
            state.activeDirectionIdx = initGmbDirIdx;
            renderRouteDetailHeader();
            await loadActiveDirectionStops(mySeq);
          } catch (err) {
            if (mySeq !== routeLoadSeq) return;
            state.isLoadingStops = false;
            state.activeStops = [];
            renderStopsList(t('etaError'));
          }
        }
      }

      async function loadActiveDirectionStops(mySeq) {
        const dir = state.selectedDirections[state.activeDirectionIdx];
        if (!dir) {
          state.isLoadingStops = false;
          renderStopsList();
          return;
        }
        state.isLoadingStops = true;
        state.activeStops = [];
        state.expandedStops.clear();
        state.vehiclePositions.clear();
        state.activeRouteMeta = null;
        state.routeMapSelectedSeq = null;
        renderRouteDetailHeader();
        renderStopsList();

        if (state.demoMode) {
          const demoKey = dir.op === 'GMB' ? `GMB|${dir.region}|${dir.route}` : `${dir.op}|${dir.route}|${dir.bound}|${dir.serviceType}`;
          const stops = DEMO_STOPS[demoKey] || [
            { seq: 1, stopId: `DEMO_${dir.route}_1`, nameTc: `${dir.origTc || '起點'}總站`, nameEn: `${dir.origEn || 'ORIGIN'} TERMINUS` },
            { seq: 2, stopId: `DEMO_${dir.route}_2`, nameTc: '中途站一（示範）', nameEn: 'INTERMEDIATE STOP 1 (DEMO)' },
            { seq: 3, stopId: `DEMO_${dir.route}_3`, nameTc: '中途站二（示範）', nameEn: 'INTERMEDIATE STOP 2 (DEMO)' },
            { seq: 4, stopId: `DEMO_${dir.route}_4`, nameTc: `${dir.destTc || '終點'}總站`, nameEn: `${dir.destEn || 'DESTINATION'} TERMINUS` },
          ];
          state.activeStops = stops.map(s => ({ ...s, stopSeq: s.seq }));
          applyFaresToActiveStops();
          state.isLoadingStops = false;
          renderRouteDetailHeader();
          renderStopsList();
          renderRouteMap(mySeq, true);
          // Auto-expand matched stop (or first stop) & populate demo vehicle positions
          fetchRouteVehiclePositions(mySeq);
          if (state.activeStops.length > 0) {
            const targetStop = resolveAndConsumeFocusStop(mySeq);
            if (targetStop === 'SWITCHED_DIR') return;
            const chosen = targetStop || state.activeStops[0];
            toggleStopEta(chosen);
            if (targetStop) scrollToActiveStop(chosen.seq);
          }
          return;
        }

        try {
          if (dir.op === 'KMB') {
            const boundStr = dir.bound === 'I' ? 'inbound' : 'outbound';
            const json = await fetchJson(API.KMB_ROUTE_STOP(dir.route, boundStr, dir.serviceType));
            if (mySeq !== routeLoadSeq) return;
            const list = Array.isArray(json?.data) ? json.data : [];
            state.activeStops = list.map(s => {
              const info = state.kmbStopsMap.get(String(s.stop));
              return {
                seq: Number(s.seq),
                stopSeq: Number(s.seq),
                stopId: String(s.stop),
                nameTc: info?.nameTc || `車站 #${s.seq}`,
                nameEn: info?.nameEn || `Stop #${s.seq}`,
                lat: info?.lat ?? null,
                lng: info?.lng ?? null,
              };
            });
            applyFaresToActiveStops();
            state.isLoadingStops = false;
            renderRouteDetailHeader();
            renderStopsList();
            // Fill any missing KMB stop names lazily
            const missing = state.activeStops.filter(s => !state.kmbStopsMap.has(s.stopId));
            if (missing.length > 0) {
              fetchStopNamesInBatches(missing, 'KMB', mySeq);
            }
          } else if (dir.op === 'CTB') {
            const boundStr = dir.bound === 'I' ? 'inbound' : 'outbound';
            const json = await fetchJson(API.CTB_ROUTE_STOP(dir.route, boundStr));
            if (mySeq !== routeLoadSeq) return;
            const list = Array.isArray(json?.data) ? json.data : [];
            state.activeStops = list.map(s => {
              const info = state.ctbStopsMap.get(String(s.stop));
              return {
                seq: Number(s.seq),
                stopSeq: Number(s.seq),
                stopId: String(s.stop),
                nameTc: info?.nameTc || (state.lang === 'tc' ? `載入站名中 (#${s.seq})...` : `Loading stop #${s.seq}...`),
                nameEn: info?.nameEn || `Loading stop #${s.seq}...`,
                lat: info?.lat ?? null,
                lng: info?.lng ?? null,
              };
            });
            applyFaresToActiveStops();
            state.isLoadingStops = false;
            renderRouteDetailHeader();
            renderStopsList();
            // Fetch uncached CTB stop names in parallel batches
            const missing = state.activeStops.filter(s => !state.ctbStopsMap.has(s.stopId));
            if (missing.length > 0) {
              fetchStopNamesInBatches(missing, 'CTB', mySeq);
            }
          } else if (dir.op === 'GMB') {
            const json = await fetchJson(API.GMB_ROUTE_STOP(dir.routeId, dir.routeSeq));
            if (mySeq !== routeLoadSeq) return;
            const list = Array.isArray(json?.data?.route_stops) ? json.data.route_stops : [];
            state.activeStops = list.map(s => {
              const coords = state.gmbStopCoordsMap.get(String(s.stop_id));
              return {
                seq: Number(s.stop_seq),
                stopSeq: Number(s.stop_seq),
                stopId: String(s.stop_id),
                nameTc: s.name_tc || s.name_en || `站 ${s.stop_seq}`,
                nameEn: s.name_en || s.name_tc || `Stop ${s.stop_seq}`,
                lat: coords?.lat ?? null,
                lng: coords?.lng ?? null,
              };
            });
            applyFaresToActiveStops();
            state.isLoadingStops = false;
            renderRouteDetailHeader();
            renderStopsList();
            const missingGmb = state.activeStops.filter(s => !state.gmbStopCoordsMap.has(s.stopId));
            if (missingGmb.length > 0) {
              fetchGmbStopCoordsInBatches(missingGmb, mySeq);
            }
          }

          // Render LandsD route map, fetch real-time vehicle positions & expand matched stop
          if (mySeq === routeLoadSeq && state.activeStops.length > 0) {
            const targetStop = resolveAndConsumeFocusStop(mySeq);
            if (targetStop === 'SWITCHED_DIR') return;
            renderRouteMap(mySeq, true);
            fetchRouteVehiclePositions(mySeq);
            const chosen = targetStop || state.activeStops[0];
            toggleStopEta(chosen);
            if (targetStop) scrollToActiveStop(chosen.seq);
          }
        } catch (err) {
          if (mySeq !== routeLoadSeq) return;
          state.isLoadingStops = false;
          renderStopsList(t('etaError'));
        }
      }

      async function fetchStopNamesInBatches(missingStops, op, mySeq) {
        const batchSize = 8;
        for (let i = 0; i < missingStops.length; i += batchSize) {
          if (mySeq !== routeLoadSeq) return;
          const batch = missingStops.slice(i, i + batchSize);
          await Promise.allSettled(batch.map(async (stop) => {
            try {
              const url = op === 'CTB' ? API.CTB_STOP_DETAIL(stop.stopId) : API.KMB_STOP_DETAIL(stop.stopId);
              const json = await fetchJson(url, 8000);
              const d = json?.data;
              if (d) {
                const lat = parseFloat(d.lat);
                const lng = parseFloat(d.long);
                const info = {
                  nameTc: d.name_tc || d.name_en || stop.stopId,
                  nameEn: d.name_en || d.name_tc || stop.stopId,
                  lat: Number.isFinite(lat) ? lat : null,
                  lng: Number.isFinite(lng) ? lng : null,
                };
                if (op === 'CTB') state.ctbStopsMap.set(stop.stopId, info);
                else state.kmbStopsMap.set(stop.stopId, info);
                stop.nameTc = info.nameTc;
                stop.nameEn = info.nameEn;
                stop.lat = info.lat;
                stop.lng = info.lng;
              }
            } catch (e) {
              // Keep fallback name
            }
          }));
          if (mySeq === routeLoadSeq) {
            renderStopsList();
            renderRouteMap(mySeq, false);
          }
        }
      }

      async function fetchGmbStopCoordsInBatches(missingStops, mySeq) {
        const batchSize = 6;
        for (let i = 0; i < missingStops.length; i += batchSize) {
          if (mySeq !== routeLoadSeq) return;
          const batch = missingStops.slice(i, i + batchSize);
          await Promise.allSettled(batch.map(async (stop) => {
            try {
              const json = await fetchJson(API.GMB_STOP_DETAIL(stop.stopId), 8000);
              const wgs = json?.data?.coordinates?.wgs84;
              const lat = parseFloat(wgs?.latitude);
              const lng = parseFloat(wgs?.longitude);
              if (Number.isFinite(lat) && Number.isFinite(lng)) {
                state.gmbStopCoordsMap.set(stop.stopId, { lat, lng });
                stop.lat = lat;
                stop.lng = lng;
              }
            } catch (e) {
              // Ignore failed coordinate fetch
            }
          }));
          if (mySeq === routeLoadSeq) renderRouteMap(mySeq, false);
        }
      }

      // =========================================================================
      // TRIPLE-TAP TO OPEN GOOGLE MAPS
      // =========================================================================
      const tapTracker = { key: '', count: 0, lastTime: 0 };

      function registerStopTap(tapKey) {
        const now = Date.now();
        if (tapTracker.key === tapKey && (now - tapTracker.lastTime) <= 650) {
          tapTracker.count += 1;
        } else {
          tapTracker.key = tapKey;
          tapTracker.count = 1;
        }
        tapTracker.lastTime = now;

        if (tapTracker.count >= 3) {
          tapTracker.count = 0;
          tapTracker.key = '';
          return true;
        }
        return false;
      }

      function openStopInGoogleMaps(stopObj) {
        if (!stopObj) return;
        const displayName = state.lang === 'tc'
          ? (stopObj.nameTc || stopObj.stopNameTc || stopObj.nameEn || stopObj.stopNameEn || '')
          : (stopObj.nameEn || stopObj.stopNameEn || stopObj.nameTc || stopObj.stopNameTc || '');

        const hasCoords = Number.isFinite(stopObj.lat) && Number.isFinite(stopObj.lng);
        const query = hasCoords
          ? `${stopObj.lat},${stopObj.lng}`
          : `${displayName} Hong Kong`;
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

        showToast(t('openingMaps', displayName));
        window.open(mapsUrl, '_blank', 'noopener,noreferrer');
      }

      // =========================================================================
      // ETA FETCHING (Single Stop & Bookmarks)
      // =========================================================================
      function makeStopKey(dir, stop) {
        if (dir.op === 'GMB') return `GMB|${dir.routeId}|${dir.routeSeq}|${stop.stopSeq}`;
        return `${dir.op}|${dir.route}|${dir.bound}|${dir.serviceType || '1'}|${stop.stopId}|${stop.seq}`;
      }

      async function fetchEtaRecord(params) {
        if (params.op === 'MTR') {
          const lineCode = params.route;
          const staCode = params.staCode;
          const key = `${lineCode}-${staCode}`;
          if (state.demoMode) {
            const ln = MTR_LINES.find(l => l.code === lineCode);
            const upDest = ln ? ln.stations[ln.stations.length - 1][0] : staCode;
            const downDest = ln ? ln.stations[0][0] : staCode;
            const now = Date.now();
            const fmt = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
            return {
              isMtr: true, loading: false, error: null, isdelay: false,
              updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              up: [
                { dest: upDest, plat: '1', ttnt: '2', clock: fmt(now + 120000), route: '' },
                { dest: upDest, plat: '1', ttnt: '6', clock: fmt(now + 360000), route: '' },
              ],
              down: [
                { dest: downDest, plat: '2', ttnt: '1', clock: fmt(now + 60000), route: '' },
                { dest: downDest, plat: '2', ttnt: '5', clock: fmt(now + 300000), route: '' },
              ],
            };
          }
          try {
            const json = await fetchJson(API.MTR_SCHEDULE(lineCode, staCode), 10000);
            const payload = json?.data?.[key] || {};
            const parseList = (arr) => (Array.isArray(arr) ? arr : []).slice(0, 3).map(tr => {
              const timeStr = String(tr.time || '');
              return {
                dest: String(tr.dest || ''),
                plat: String(tr.plat || ''),
                ttnt: String(tr.ttnt ?? ''),
                clock: timeStr.length >= 16 ? timeStr.slice(11, 16) : '',
                route: String(tr.route || ''),
              };
            });
            return {
              isMtr: true, loading: false, error: null, isdelay: json?.isdelay === 'Y',
              up: parseList(payload.UP),
              down: parseList(payload.DOWN),
              updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            };
          } catch (err) {
            return { isMtr: true, loading: false, error: t('etaError'), isdelay: false, up: [], down: [], updatedAt: '' };
          }
        }

        if (state.demoMode) {
          const now = Date.now();
          const base = (parseInt(String(params.stopSeq || params.seq || 1), 10) % 5) + 1;
          return {
            loading: false,
            error: null,
            enabled: true,
            updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            items: [
              { eta: new Date(now + base * 60000).toISOString(), rmkTc: '實時班次 (示範)', rmkEn: 'Live (Demo)' },
              { eta: new Date(now + (base + 8) * 60000).toISOString(), rmkTc: '實時班次 (示範)', rmkEn: 'Live (Demo)' },
              { eta: new Date(now + (base + 18) * 60000).toISOString(), rmkTc: '預定班次 (示範)', rmkEn: 'Scheduled (Demo)' },
            ],
          };
        }

        const fetchSingleBusOpEta = async (op, stopId, route, bound, serviceType, seq) => {
          if (op === 'KMB') {
            const json = await fetchJson(API.KMB_ETA(stopId, route, serviceType || '1'));
            const raw = Array.isArray(json?.data) ? json.data : [];
            return raw
              .filter(x => (!bound || x.dir === bound) && (!seq || Number(x.seq) === Number(seq) || raw.every(r => Number(r.seq) !== Number(seq))))
              .sort((a, b) => (a.eta_seq || 0) - (b.eta_seq || 0))
              .slice(0, 3)
              .map(x => ({
                eta: x.eta || null,
                rmkTc: x.rmk_tc || '',
                rmkEn: x.rmk_en || '',
                co: 'KMB',
              }));
          }
          if (op === 'CTB') {
            const json = await fetchJson(API.CTB_ETA(stopId, route));
            const raw = Array.isArray(json?.data) ? json.data : [];
            return raw
              .filter(x => !bound || x.dir === bound)
              .sort((a, b) => (a.eta_seq || 0) - (b.eta_seq || 0))
              .slice(0, 3)
              .map(x => ({
                eta: x.eta || null,
                rmkTc: x.rmk_tc || '',
                rmkEn: x.rmk_en || '',
                co: 'CTB',
              }));
          }
          return [];
        };

        const findJointPartner = (p) => {
          const rUp = String(p.route || '').toUpperCase();
          if (!state.jointRoutesSet.has(rUp)) return null;
          const bKey = `${p.op}|${rUp}|${p.bound || 'O'}|${p.stopId}`;
          const anyKey = `${p.op}|${rUp}|*|${p.stopId}`;
          const direct = state.jointStopPairs.get(bKey) || state.jointStopPairs.get(anyKey);
          if (direct) return direct;
          if (Number.isFinite(p.lat) && Number.isFinite(p.lng) && state.nearbyStopsCatalog.length > 0) {
            const otherOp = p.op === 'KMB' ? 'CTB' : 'KMB';
            let best = null;
            let bestD = 120;
            for (const s of state.nearbyStopsCatalog) {
              if (s.op !== otherOp) continue;
              const matchR = (s.routes || []).find(r => String(r.route).toUpperCase() === rUp);
              if (!matchR) continue;
              const d = haversineMeters(p.lat, p.lng, s.lat, s.lng);
              if (d < bestD) {
                bestD = d;
                best = { partnerOp: otherOp, partnerStopId: s.stopId, partnerBound: matchR.boundHint || null, route: rUp };
              }
            }
            if (best) return best;
          }
          return null;
        };

        try {
          if (params.op === 'KMB' || params.op === 'CTB') {
            const partner = findJointPartner(params);
            if (partner) {
              const [resA, resB] = await Promise.allSettled([
                fetchSingleBusOpEta(params.op, params.stopId, params.route, params.bound, params.serviceType, params.seq),
                fetchSingleBusOpEta(partner.partnerOp, partner.partnerStopId, partner.route, partner.partnerBound, '1', null),
              ]);
              const listA = resA.status === 'fulfilled' ? resA.value : [];
              const listB = resB.status === 'fulfilled' ? resB.value : [];
              if (resA.status === 'rejected' && resB.status === 'rejected') {
                throw resA.reason || new Error('ETA fetch failed');
              }
              const combined = [...listA, ...listB];
              const withTime = combined
                .filter(x => x.eta && !Number.isNaN(Date.parse(x.eta)))
                .sort((a, b) => Date.parse(a.eta) - Date.parse(b.eta));
              const finalItems = withTime.length > 0
                ? withTime.slice(0, 5)
                : combined.slice(0, 3);
              return {
                loading: false,
                error: null,
                enabled: true,
                isJoint: true,
                updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                items: finalItems,
              };
            }

            const single = await fetchSingleBusOpEta(params.op, params.stopId, params.route, params.bound, params.serviceType, params.seq);
            return {
              loading: false,
              error: null,
              enabled: true,
              isJoint: false,
              updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              items: single,
            };
          }

          if (params.op === 'GMB') {
            const json = await fetchJson(API.GMB_ETA(params.routeId, params.routeSeq, params.stopSeq));
            const d = json?.data;
            if (!d || d.enabled === false) {
              return {
                loading: false,
                error: null,
                enabled: false,
                updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                items: [],
              };
            }
            const list = Array.isArray(d.eta) ? d.eta : [];
            return {
              loading: false,
              error: null,
              enabled: true,
              updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              items: list.slice(0, 3).map(x => ({
                eta: x.timestamp || null,
                diff: typeof x.diff === 'number' ? x.diff : null,
                rmkTc: x.remarks_tc || '',
                rmkEn: x.remarks_en || '',
              })),
            };
          }
        } catch (err) {
          return {
            loading: false,
            error: t('etaError'),
            enabled: true,
            updatedAt: '',
            items: [],
          };
        }
        return { loading: false, error: t('etaError'), enabled: true, updatedAt: '', items: [] };
      }

      function computeVehiclePositionsFromStopSecs(stopSecMap) {
        const positions = new Map();
        const stops = state.activeStops;
        if (!stops || stops.length === 0) return positions;

        // Each physical vehicle produces ONE downward wavefront where ETA drops
        // significantly compared to the previous stop (prevSec - curSec >= 60s),
        // because the previous stop has already been passed and now shows the next bus behind.
        // Downstream stops for the same bus have non-decreasing ETAs, so they will NOT duplicate icons.
        let prevSec = null;
        let seenFirstValid = false;

        for (let i = 0; i < stops.length; i++) {
          const seq = stops[i].seq;
          const curSec = stopSecMap.has(seq) ? stopSecMap.get(seq) : null;
          if (curSec === null) continue;

          if (!seenFirstValid) {
            seenFirstValid = true;
            if (curSec <= 90) {
              positions.set(seq, { status: 'at', mins: Math.round(curSec / 60) });
            }
          } else if (prevSec !== null && (prevSec - curSec) >= 60 && curSec <= 900) {
            positions.set(seq, {
              status: curSec <= 60 ? 'at' : 'approaching',
              mins: Math.round(curSec / 60),
            });
          }

          prevSec = curSec;
        }
        return positions;
      }

      async function fetchRouteVehiclePositions(mySeq) {
        const dir = state.selectedDirections[state.activeDirectionIdx];
        if (!dir || state.activeStops.length === 0) return;

        if (state.demoMode) {
          const demoMap = new Map();
          const len = state.activeStops.length;
          if (len >= 2) demoMap.set(state.activeStops[1].seq, { status: 'approaching', mins: 2 });
          if (len >= 4) demoMap.set(state.activeStops[3].seq, { status: 'at', mins: 0 });
          state.vehiclePositions = demoMap;
          renderStopsList();
          drawRouteVehicleMarkers();
          return;
        }

        const stopSecMap = new Map();

        try {
          if (dir.op === 'KMB') {
            // Single official endpoint returns ETAs for all stops along this KMB route
            const json = await fetchJson(API.KMB_ROUTE_ETA(dir.route, dir.serviceType || '1'), 12000);
            if (mySeq !== routeLoadSeq) return;
            const raw = Array.isArray(json?.data) ? json.data : [];
            const nowStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const grouped = new Map();

            for (const x of raw) {
              if (dir.bound && x.dir !== dir.bound) continue;
              const sSeq = Number(x.seq);
              if (!grouped.has(sSeq)) grouped.set(sSeq, []);
              grouped.get(sSeq).push(x);
            }

            for (const stop of state.activeStops) {
              const arr = (grouped.get(stop.seq) || [])
                .sort((a, b) => (a.eta_seq || 0) - (b.eta_seq || 0))
                .slice(0, 3)
                .map(x => ({ eta: x.eta || null, rmkTc: x.rmk_tc || '', rmkEn: x.rmk_en || '' }));

              if (arr.length > 0) {
                const key = makeStopKey(dir, stop);
                state.stopEtas.set(key, { loading: false, error: null, enabled: true, updatedAt: nowStr, items: arr });
                const firstSec = computeDiffSeconds(arr[0].eta, null);
                if (firstSec !== null) stopSecMap.set(stop.seq, firstSec);
              }
            }

            state.vehiclePositions = computeVehiclePositionsFromStopSecs(stopSecMap);
            renderStopsList();
            drawRouteVehicleMarkers();
            return;
          }

          // For CTB & GMB: progressively scan stops in small parallel batches
          const batchSize = 6;
          for (let i = 0; i < state.activeStops.length; i += batchSize) {
            if (mySeq !== routeLoadSeq) return;
            const batch = state.activeStops.slice(i, i + batchSize);
            await Promise.allSettled(batch.map(async (stop) => {
              const res = await fetchEtaRecord({
                op: dir.op,
                route: dir.route,
                bound: dir.bound,
                serviceType: dir.serviceType,
                routeId: dir.routeId,
                routeSeq: dir.routeSeq,
                stopSeq: stop.stopSeq,
                seq: stop.seq,
                stopId: stop.stopId,
              });
              if (mySeq !== routeLoadSeq) return;
              if (!res.error && res.enabled !== false && res.items && res.items.length > 0) {
                const key = makeStopKey(dir, stop);
                state.stopEtas.set(key, res);
                const firstSec = computeDiffSeconds(res.items[0].eta, res.items[0].diff);
                if (firstSec !== null) stopSecMap.set(stop.seq, firstSec);
              }
            }));
            if (mySeq === routeLoadSeq) {
              const nextPos = computeVehiclePositionsFromStopSecs(stopSecMap);
              if (nextPos.size !== state.vehiclePositions.size || nextPos.size > 0) {
                state.vehiclePositions = nextPos;
                renderStopsList();
                drawRouteVehicleMarkers();
              }
            }
          }
        } catch (e) {
          // If route ETA scan fails, do not show any vehicle icons
        }
      }

      async function toggleStopEta(stop, forceOpen = false) {
        const dir = state.selectedDirections[state.activeDirectionIdx];
        if (!dir) return;
        const key = makeStopKey(dir, stop);
        if (state.expandedStops.has(key) && !forceOpen) {
          state.expandedStops.delete(key);
          renderStopsList();
          return;
        }
        state.expandedStops.add(key);
        focusRouteMapStop(stop);
        await refreshStopEta(dir, stop);
      }

      async function refreshStopEta(dir, stop) {
        const key = makeStopKey(dir, stop);
        state.stopEtas.set(key, { loading: true, error: null, enabled: true, items: [], updatedAt: '' });
        renderStopsList();

        const result = await fetchEtaRecord({
          op: dir.op,
          route: dir.route,
          bound: dir.bound,
          serviceType: dir.serviceType,
          routeId: dir.routeId,
          routeSeq: dir.routeSeq,
          stopSeq: stop.stopSeq,
          seq: stop.seq,
          stopId: stop.stopId,
          lat: stop.lat,
          lng: stop.lng,
        });
        state.stopEtas.set(key, result);
        renderStopsList();
      }

      async function refreshAllExpandedStops() {
        const dir = state.selectedDirections[state.activeDirectionIdx];
        if (!dir) return;
        const targets = state.activeStops.filter(s => state.expandedStops.has(makeStopKey(dir, s)));
        const icon = document.getElementById('icon-refresh-detail');
        if (icon) icon.classList.add('animate-spin');
        await Promise.allSettled([
          fetchRouteVehiclePositions(routeLoadSeq),
          ...targets.map(s => refreshStopEta(dir, s)),
        ]);
        if (icon) icon.classList.remove('animate-spin');
      }

      // =========================================================================
      // BOOKMARKS MANAGEMENT
      // =========================================================================
      function makeBookmarkId(dir, stop) {
        if (dir.op === 'GMB') return `GMB|${dir.region}|${dir.route}|${dir.routeId}|${dir.routeSeq}|${stop.stopSeq}`;
        return `${dir.op}|${dir.route}|${dir.bound}|${dir.serviceType || '1'}|${stop.stopId}`;
      }

      function isBookmarked(dir, stop) {
        const id = makeBookmarkId(dir, stop);
        return state.bookmarks.some(b => b.id === id);
      }

      function toggleBookmark(dir, stop) {
        const id = makeBookmarkId(dir, stop);
        const idx = state.bookmarks.findIndex(b => b.id === id);
        if (idx >= 0) {
          state.bookmarks.splice(idx, 1);
          state.bookmarkEtas.delete(id);
          showToast(t('removedBookmark'));
        } else {
          state.bookmarks.unshift({
            id,
            op: dir.op,
            route: dir.route,
            bound: dir.bound || '',
            serviceType: dir.serviceType || '1',
            region: dir.region || '',
            routeId: dir.routeId || '',
            routeSeq: dir.routeSeq || '',
            stopSeq: stop.stopSeq || stop.seq || 1,
            seq: stop.seq || 1,
            stopId: stop.stopId,
            stopNameTc: stop.nameTc,
            stopNameEn: stop.nameEn,
            destTc: dir.destTc || '',
            destEn: dir.destEn || '',
            fare: stop.fare || null,
            fareHoliday: stop.fareHoliday || null,
            lat: Number.isFinite(stop.lat) ? stop.lat : null,
            lng: Number.isFinite(stop.lng) ? stop.lng : null,
            regions: inferRegions({ op: dir.op, route: dir.route, region: dir.region, origTc: dir.origTc, destTc: dir.destTc, origEn: dir.origEn, destEn: dir.destEn, stopNameTc: stop.nameTc, stopNameEn: stop.nameEn }),
          });
          showToast(t('addedBookmark'));
        }
        safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
        updateBookmarkBadge();
        renderStopsList();
        if (state.activeTab === 'bookmarks') {
          renderBookmarksView();
        }
      }

      function makeMtrBookmarkId(lineCode, staCode) {
        return `MTR|${lineCode}|${staCode}`;
      }

      function isMtrBookmarked(lineCode, staCode) {
        const id = makeMtrBookmarkId(lineCode, staCode);
        return state.bookmarks.some(b => b.id === id);
      }

      function toggleMtrBookmark(lineCode, staCode) {
        const ln = MTR_LINES.find(l => l.code === lineCode);
        if (!ln) return;
        const sta = ln.stations.find(([c]) => c === staCode);
        if (!sta) return;
        const [code, tc, en] = sta;
        const id = makeMtrBookmarkId(lineCode, code);
        const idx = state.bookmarks.findIndex(b => b.id === id);

        if (idx >= 0) {
          state.bookmarks.splice(idx, 1);
          state.bookmarkEtas.delete(id);
          showToast(t('removedBookmark'));
        } else {
          state.bookmarks.unshift({
            id,
            op: 'MTR',
            route: ln.code,
            staCode: code,
            lineNameTc: ln.nameTc,
            lineNameEn: ln.nameEn,
            lineColor: ln.color,
            upTc: ln.upTc,
            upEn: ln.upEn,
            downTc: ln.downTc,
            downEn: ln.downEn,
            stopNameTc: `${tc}站`,
            stopNameEn: `${en} Station`,
            destTc: `${ln.stations[0][1]} ↔ ${ln.stations[ln.stations.length - 1][1]}`,
            destEn: `${ln.stations[0][2]} ↔ ${ln.stations[ln.stations.length - 1][2]}`,
            lat: null,
            lng: null,
            regions: inferRegions({ op: 'MTR', route: ln.code, stopNameTc: tc, stopNameEn: en }),
          });
          showToast(t('addedBookmark'));
        }

        safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
        updateBookmarkBadge();
        renderMtrStationsList();
        if (state.activeTab === 'bookmarks') {
          renderBookmarksView();
        }
      }

      function removeBookmarkById(id) {
        state.bookmarks = state.bookmarks.filter(b => b.id !== id);
        state.bookmarkEtas.delete(id);
        safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
        updateBookmarkBadge();
        renderBookmarksView();
        renderStopsList();
        if (state.selectedMtrLine) renderMtrStationsList();
        showToast(t('removedBookmark'));
      }

      function moveBookmark(id, direction) {
        const visible = getFilteredBookmarks();
        const visIdx = visible.findIndex(b => b.id === id);
        if (visIdx < 0) return;
        const swapVisIdx = visIdx + direction;
        if (swapVisIdx < 0 || swapVisIdx >= visible.length) return;

        const targetId = visible[swapVisIdx].id;
        const fullIdxA = state.bookmarks.findIndex(b => b.id === id);
        const fullIdxB = state.bookmarks.findIndex(b => b.id === targetId);
        if (fullIdxA < 0 || fullIdxB < 0) return;

        const temp = state.bookmarks[fullIdxA];
        state.bookmarks[fullIdxA] = state.bookmarks[fullIdxB];
        state.bookmarks[fullIdxB] = temp;

        safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
        renderBookmarksView();
      }

      function district18ToRegion(dCode) {
        const d = HK_DISTRICTS_18.find(x => x.code === dCode);
        return d ? d.region : null;
      }

      function getBookmarkRemainingRegions(bm) {
        if (!bm) return ['KLN'];
        if (bm.op === 'GMB' && bm.region && ['HKI', 'KLN', 'NT'].includes(bm.region)) {
          return [bm.region];
        }
        if (bm.op === 'MTR') {
          const coords = MTR_CORE_COORDS[bm.staCode];
          if (coords) {
            const dCode = inferHkDistrict18(bm.stopNameTc, bm.stopNameEn, coords[0], coords[1]);
            const reg = district18ToRegion(dCode);
            if (reg) return [reg];
          }
          const dList = MTR_LINE_DISTRICTS_18[bm.lineCode] || [];
          const regs = [...new Set(dList.map(district18ToRegion).filter(Boolean))];
          return regs.length > 0 ? regs : ['KLN'];
        }

        // 1. Authoritative: inspect ONLY the boarding stop and remaining downstream stops in state.plannerRoutes
        if (Array.isArray(state.plannerRoutes) && state.plannerRoutes.length > 0) {
          const rUp = String(bm.route || '').toUpperCase();
          const cands = state.plannerRoutes.filter(pr =>
            String(pr.route || '').toUpperCase() === rUp &&
            (pr.op === bm.op || (Array.isArray(pr.ops) && pr.ops.includes(bm.op)))
          );
          let matchedPr = null;
          let boardIdx = -1;
          const bmNormStop = normalizeStopNameForMatch(bm.stopNameTc || bm.stopNameEn);
          const bmNormDest = normalizeStopNameForMatch(bm.destTc || bm.destEn);

          // Prefer direction whose destination matches bm.destTc
          const orderedCands = [...cands].sort((a, b) => {
            const aDest = normalizeStopNameForMatch(a.destTc || a.destEn);
            const bDest = normalizeStopNameForMatch(b.destTc || b.destEn);
            const aHit = bmNormDest && aDest && (aDest === bmNormDest || aDest.includes(bmNormDest) || bmNormDest.includes(aDest)) ? 1 : 0;
            const bHit = bmNormDest && bDest && (bDest === bmNormDest || bDest.includes(bmNormDest) || bmNormDest.includes(bDest)) ? 1 : 0;
            if (bHit !== aHit) return bHit - aHit;
            const aBound = bm.bound && a.bound === bm.bound ? 1 : 0;
            const bBound = bm.bound && b.bound === bm.bound ? 1 : 0;
            return bBound - aBound;
          });

          for (const pr of orderedCands) {
            if (!Array.isArray(pr.stops) || pr.stops.length === 0) continue;
            let idx = bm.stopId ? pr.stops.findIndex(s => String(s.stopId) === String(bm.stopId)) : -1;
            if (idx < 0 && Number.isFinite(bm.lat) && Number.isFinite(bm.lng)) {
              let bestD = 90;
              for (let i = 0; i < pr.stops.length; i++) {
                const st = pr.stops[i];
                if (!Number.isFinite(st.lat) || !Number.isFinite(st.lng)) continue;
                const d = haversineMeters(bm.lat, bm.lng, st.lat, st.lng);
                if (d < bestD) { bestD = d; idx = i; }
              }
            }
            if (idx < 0 && bmNormStop) {
              idx = pr.stops.findIndex(s => normalizeStopNameForMatch(s.nameTc || s.nameEn) === bmNormStop);
            }
            if (idx >= 0) {
              matchedPr = pr;
              boardIdx = idx;
              break;
            }
          }

          if (matchedPr && boardIdx >= 0) {
            const remRegs = [];
            for (let i = boardIdx; i < matchedPr.stops.length; i++) {
              const st = matchedPr.stops[i];
              if (!Number.isFinite(st.lat) || !Number.isFinite(st.lng)) continue;
              const dCode = inferHkDistrict18(st.nameTc, st.nameEn, st.lat, st.lng);
              const reg = district18ToRegion(dCode);
              if (reg && !remRegs.includes(reg)) remRegs.push(reg);
            }
            if (remRegs.length > 0) return remRegs;
          }
        }

        // 2. Fallback (before route DB loads): use ONLY boarding stop coord + destination (never origin or blind 1xx/6xx/9xx HKI)
        const fallbackRegs = [];
        if (Number.isFinite(bm.lat) && Number.isFinite(bm.lng)) {
          const dCode = inferHkDistrict18(bm.stopNameTc, bm.stopNameEn, bm.lat, bm.lng);
          const reg = district18ToRegion(dCode);
          if (reg && !fallbackRegs.includes(reg)) fallbackRegs.push(reg);
        }
        const destTc = `${bm.destTc || ''} ${bm.stopNameTc || ''}`.trim();
        for (const reg of ['KLN', 'HKI', 'NT']) {
          if (destTc && HK_REGION_KEYWORDS[reg].some(kw => /[\u4e00-\u9fff]/.test(kw) && destTc.includes(kw))) {
            if (!fallbackRegs.includes(reg)) fallbackRegs.push(reg);
          }
        }
        if (fallbackRegs.length > 0) return fallbackRegs;
        return bm.op === 'CTB' ? ['HKI'] : ['KLN'];
      }

      function getFilteredBookmarks() {
        return state.bookmarks.filter(bm => {
          if (state.bmOpFilter !== 'ALL' && bm.op !== state.bmOpFilter) return false;
          if (state.bmRegionFilter !== 'ALL') {
            const regs = getBookmarkRemainingRegions(bm);
            if (!regs.includes(state.bmRegionFilter)) return false;
          }
          return true;
        });
      }

      async function refreshAllBookmarkEtas() {
        if (state.bookmarks.length === 0) {
          renderBookmarksView();
          return;
        }
        const icon = document.getElementById('icon-refresh-bookmarks');
        if (icon) icon.classList.add('animate-spin');

        for (const bm of state.bookmarks) {
          if (!state.bookmarkEtas.has(bm.id)) {
            state.bookmarkEtas.set(bm.id, { loading: true, error: null, enabled: true, items: [], updatedAt: '' });
          }
        }
        renderBookmarksView();

        await Promise.allSettled(state.bookmarks.map(async (bm) => {
          const res = await fetchEtaRecord(bm);
          state.bookmarkEtas.set(bm.id, res);
          renderBookmarksView();
        }));

        if (icon) icon.classList.remove('animate-spin');
      }

      // =========================================================================
      // RENDERING FUNCTIONS
      // =========================================================================
      function renderEtaChipsHtml(etaRec) {
        if (!etaRec) return '';
        if (etaRec.loading) {
          return `<div class="flex items-center gap-2 text-xs text-slate-400 py-1.5">
            <span class="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
            <span>${escHtml(t('loadingEta'))}</span>
          </div>`;
        }
        if (etaRec.error) {
          return `<div class="text-xs text-rose-600 dark:text-rose-400 py-1 flex items-center gap-1.5">
            <i data-lucide="alert-circle" class="w-3.5 h-3.5 shrink-0"></i>
            <span>${escHtml(etaRec.error)}</span>
          </div>`;
        }
        if (etaRec.enabled === false) {
          return `<div class="text-xs text-slate-400 py-1">${escHtml(t('etaDisabled'))}</div>`;
        }
        if (!etaRec.items || etaRec.items.length === 0) {
          return `<div class="text-xs text-slate-400 py-1">${escHtml(t('noEta'))}</div>`;
        }

        const rows = etaRec.items.map((item, idx) => {
          const f = formatEtaItem(item);
          if (f.isUnavailable) {
            return `<div class="flex items-center justify-between py-1 text-xs text-slate-500 dark:text-slate-400">
              <span>${escHtml(f.primary)}</span>
            </div>`;
          }
          const badgeClass = idx === 0
            ? (f.isArriving
                ? 'text-emerald-600 dark:text-emerald-400 font-extrabold text-base'
                : 'text-sky-600 dark:text-sky-400 font-extrabold text-base')
            : 'text-slate-700 dark:text-slate-200 font-bold text-sm';

          const jointCoBadge = (etaRec.isJoint && item.co)
            ? (item.co === 'KMB'
                ? `<span class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 shrink-0">${escHtml(t('opKmbShort'))}</span>`
                : `<span class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 shrink-0">${escHtml(t('opCtb'))}</span>`)
            : '';

          return `<div class="flex items-center justify-between py-0.5 gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${idx === 0 ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}">${idx + 1}</span>
              ${jointCoBadge}
              <span class="${badgeClass} tabular-nums">${escHtml(f.primary)}</span>
              ${f.remark ? `<span class="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 truncate max-w-[140px]">${escHtml(f.remark)}</span>` : ''}
            </div>
            ${f.secondary ? `<span class="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">${escHtml(f.secondary)}</span>` : ''}
          </div>`;
        }).join('');

        return `<div class="divide-y divide-slate-100 dark:divide-slate-800/70">${rows}</div>
          ${etaRec.updatedAt ? `<div class="mt-1 text-[10px] text-slate-400 font-mono text-right">${escHtml(t('updatedAt'))} ${escHtml(etaRec.updatedAt)}</div>` : ''}`;
      }

      function getFilteredRoutes() {
        const q = state.searchQuery.trim().toLowerCase();
        return state.routes.filter(r => {
          if (state.operatorFilter !== 'ALL' && r.op !== state.operatorFilter) return false;
          if (state.gmbRegion !== 'ALL') {
            const regs = r.regions || inferRegions(r);
            if (!regs.includes(state.gmbRegion)) return false;
          }
          if (!q) return true;
          if (r.route.toLowerCase().includes(q)) return true;
          if (r.origTc.toLowerCase().includes(q) || r.destTc.toLowerCase().includes(q)) return true;
          if (r.origEn.toLowerCase().includes(q) || r.destEn.toLowerCase().includes(q)) return true;
          return false;
        });
      }

      function mergeJointKmbCtbRouteList(routes) {
        const kmbByRoute = new Map();
        const out = [];
        for (const r of routes) {
          if (r.op === 'KMB') {
            const copy = { ...r, isJointMerged: false };
            const code = String(r.route).toUpperCase();
            if (!kmbByRoute.has(code)) kmbByRoute.set(code, []);
            kmbByRoute.get(code).push(copy);
            out.push(copy);
          } else if (r.op === 'CTB') {
            const code = String(r.route).toUpperCase();
            const kmbList = kmbByRoute.get(code);
            let matchedKmb = null;
            if (kmbList && kmbList.length > 0) {
              const cDest = normalizeStopNameForMatch(r.destTc || r.destEn);
              const cOrig = normalizeStopNameForMatch(r.origTc || r.origEn);
              matchedKmb = kmbList.find(k => {
                const kDest = normalizeStopNameForMatch(k.destTc || k.destEn);
                const kOrig = normalizeStopNameForMatch(k.origTc || k.origEn);
                const destMatch = cDest && kDest && (cDest === kDest || cDest.includes(kDest) || kDest.includes(cDest));
                const origMatch = cOrig && kOrig && (cOrig === kOrig || cOrig.includes(kOrig) || kOrig.includes(cOrig));
                return destMatch || (origMatch && state.jointRoutesSet && state.jointRoutesSet.has(code));
              });
            }
            if (matchedKmb) {
              matchedKmb.isJointMerged = true;
            } else {
              out.push(r);
            }
          } else {
            out.push(r);
          }
        }
        return out;
      }

      function renderRouteList() {
        const container = document.getElementById('route-list');
        if (!container) return;
        const summaryEl = document.getElementById('route-list-summary');
        const moreWrap = document.getElementById('route-list-more-wrap');
        const btnMore = document.getElementById('btn-load-more');
        const countAllEl = document.getElementById('count-all');

        if (countAllEl) {
          countAllEl.textContent = state.routes.length > 0 ? `(${state.routes.length})` : '';
        }

        if (state.isLoadingRoutes) {
          summaryEl.textContent = t('loadingRoutes');
          moreWrap.classList.add('hidden');
          container.innerHTML = Array.from({ length: 6 }).map(() => `
            <div class="p-3.5 animate-pulse flex items-center gap-3">
              <div class="w-14 h-9 rounded-lg bg-slate-200 dark:bg-slate-800"></div>
              <div class="flex-1 space-y-2">
                <div class="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-2/3"></div>
                <div class="h-2.5 bg-slate-100 dark:bg-slate-800/60 rounded w-1/3"></div>
              </div>
            </div>
          `).join('');
          return;
        }

        const rawFiltered = getFilteredRoutes();
        const filtered = state.operatorFilter === 'ALL' ? mergeJointKmbCtbRouteList(rawFiltered) : rawFiltered;
        summaryEl.textContent = t('routesFound', filtered.length, state.routes.length);

        if (filtered.length === 0) {
          moreWrap.classList.add('hidden');
          container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">
            <i data-lucide="search-x" class="w-8 h-8 mx-auto mb-2 opacity-60"></i>
            <p>${escHtml(t('noRouteMatch'))}</p>
          </div>`;
          lucide.createIcons();
          return;
        }

        // Prioritize exact route matches first when searching
        const q = state.searchQuery.trim().toLowerCase();
        const ordered = q
          ? [...filtered].sort((a, b) => {
              const aExact = a.route.toLowerCase() === q ? 0 : (a.route.toLowerCase().startsWith(q) ? 1 : 2);
              const bExact = b.route.toLowerCase() === q ? 0 : (b.route.toLowerCase().startsWith(q) ? 1 : 2);
              if (aExact !== bExact) return aExact - bExact;
              return naturalRouteSort(a, b);
            })
          : filtered;

        const slice = ordered.slice(0, state.displayLimit);
        const activeKey = state.selectedRoute?.key || '';

        container.innerHTML = slice.map((r, rIdx) => {
          const isSelected = r.key === activeKey;
          const dest = state.lang === 'tc' ? (r.destTc || r.destEn) : (r.destEn || r.destTc);
          const orig = state.lang === 'tc' ? (r.origTc || r.origEn) : (r.origEn || r.origTc);
          const subtitle = r.op === 'GMB' && !dest
            ? t('gmbTapToLoad')
            : `${t('toPrefix')}${dest}`;

          return `<button type="button" data-route-key="${escHtml(r.key)}"
            class="route-row w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${isSelected ? 'bg-sky-50/80 dark:bg-sky-950/40 ring-1 ring-inset ring-sky-500/30' : (rIdx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent')}">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-16 shrink-0 flex flex-col items-start gap-1">
                <span class="text-lg font-extrabold font-mono tracking-tight leading-none ${isSelected ? 'text-sky-600 dark:text-sky-400' : ''}">${escHtml(r.route)}</span>
                ${r.isJointMerged
                  ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200 tracking-wide">${state.lang === 'tc' ? '九巴/城巴' : 'KMB/CTB'}</span>`
                  : getOpBadgeHtml(r.op, r.region)}
              </div>
              <div class="min-w-0">
                <div class="text-sm font-semibold truncate">${escHtml(subtitle)}</div>
                ${orig ? `<div class="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">${escHtml(orig)} → ${escHtml(dest)}</div>` : ''}
                ${r.op === 'KMB' && r.serviceType !== '1' ? `<span class="inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">${escHtml(t('specialTrip'))}</span>` : ''}
              </div>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0"></i>
          </button>`;
        }).join('');

        if (ordered.length > state.displayLimit) {
          moreWrap.classList.remove('hidden');
          btnMore.textContent = t('loadMore', ordered.length - state.displayLimit);
        } else {
          moreWrap.classList.add('hidden');
        }

        lucide.createIcons();
      }

      function renderRouteDetailHeader() {
        const r = state.selectedRoute;
        if (!r || !document.getElementById('detail-route-num')) return;
        const dir = state.selectedDirections[state.activeDirectionIdx];

        const badgeEl = document.getElementById('detail-op-badge');
        const isJointRoute = (r.op === 'KMB' || r.op === 'CTB') && state.jointRoutesSet.has(String(r.route).toUpperCase());
        const jointTag = isJointRoute
          ? ` <span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">${escHtml(t('jointKmbCtbBadge'))}</span>`
          : '';
        badgeEl.outerHTML = `<span id="detail-op-badge" class="inline-flex items-center gap-1">${getOpBadgeHtml(r.op, r.region)}${jointTag}</span>`;
        document.getElementById('detail-route-num').textContent = r.route;

        const fullFareEl = document.getElementById('detail-full-fare');
        const firstFareStop = state.activeStops.find(s => formatFareVal(s.fare));
        if (fullFareEl) {
          if (firstFareStop) {
            const fStr = formatFareVal(firstFareStop.fare);
            const hStr = formatFareVal(firstFareStop.fareHoliday);
            fullFareEl.textContent = hStr
              ? `${t('fullFare')} ${fStr} (${t('holidayFare')} ${hStr})`
              : `${t('fullFare')} ${fStr}`;
            fullFareEl.classList.remove('hidden');
          } else {
            fullFareEl.classList.add('hidden');
          }
        }

        const svcTag = document.getElementById('detail-service-tag');
        if (dir && dir.op === 'KMB' && dir.serviceType !== '1') {
          svcTag.textContent = t('specialTrip');
          svcTag.classList.remove('hidden');
        } else {
          svcTag.classList.add('hidden');
        }

        const destEl = document.getElementById('detail-route-dest');
        if (dir) {
          const orig = state.lang === 'tc' ? (dir.origTc || dir.origEn) : (dir.origEn || dir.origTc);
          const dest = state.lang === 'tc' ? (dir.destTc || dir.destEn) : (dir.destEn || dir.destTc);
          destEl.innerHTML = orig
            ? `<span>${escHtml(orig)}</span><i data-lucide="arrow-right" class="w-3.5 h-3.5 text-slate-400"></i><span class="text-sky-600 dark:text-sky-400">${escHtml(dest)}</span>`
            : `<span>${escHtml(t('toPrefix'))}${escHtml(dest)}</span>`;
        } else {
          destEl.textContent = t('loadingStops');
        }

        const dirsContainer = document.getElementById('detail-directions');
        if (state.selectedDirections.length > 1) {
          dirsContainer.classList.remove('hidden');
          dirsContainer.classList.add('flex');
          dirsContainer.innerHTML = state.selectedDirections.map((d, idx) => {
            const active = idx === state.activeDirectionIdx;
            const lbl = state.lang === 'tc' ? d.labelTc : d.labelEn;
            return `<button type="button" data-dir-idx="${idx}" title="${escHtml(lbl)}"
              class="dir-btn w-full text-left truncate px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold leading-tight transition border ${active
                ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}">
              ${escHtml(lbl)}
            </button>`;
          }).join('');
        } else {
          dirsContainer.classList.add('hidden');
          dirsContainer.classList.remove('flex');
          dirsContainer.innerHTML = '';
        }

        lucide.createIcons();
      }

      function renderStopsList(errorMsg) {
        const container = document.getElementById('detail-stops-list');
        const countEl = document.getElementById('detail-stop-count');
        const dir = state.selectedDirections[state.activeDirectionIdx];

        if (state.isLoadingStops) {
          countEl.textContent = '';
          container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <span class="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
            <span>${escHtml(t('loadingStops'))}</span>
          </div>`;
          return;
        }

        if (errorMsg) {
          countEl.textContent = '';
          container.innerHTML = `<div class="p-8 text-center text-xs text-rose-500">${escHtml(errorMsg)}</div>`;
          return;
        }

        const q = state.stopFilterQuery.trim().toLowerCase();
        const filteredStops = q
          ? state.activeStops.filter(s => s.nameTc.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q))
          : state.activeStops;

        countEl.textContent = t('stopsCount', filteredStops.length);

        if (filteredStops.length === 0) {
          container.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">${escHtml(q ? t('noStopMatch') : t('noEta'))}</div>`;
          return;
        }

        const lastSeq = state.activeStops.length > 0 ? state.activeStops[state.activeStops.length - 1].seq : -1;
        const hasAnyVehicle = state.vehiclePositions.size > 0;
        const vehicleColorCls = dir?.op === 'KMB'
          ? 'text-red-600 dark:text-red-400'
          : (dir?.op === 'CTB' ? 'text-amber-500 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400');

        container.innerHTML = filteredStops.map((stop, idx) => {
          const stopKey = dir ? makeStopKey(dir, stop) : String(stop.seq);
          const isExpanded = state.expandedStops.has(stopKey);
          const etaRec = state.stopEtas.get(stopKey);
          const starred = dir ? isBookmarked(dir, stop) : false;
          const stopName = state.lang === 'tc' ? (stop.nameTc || stop.nameEn) : (stop.nameEn || stop.nameTc);
          const stopSub = state.lang === 'tc' ? stop.nameEn : stop.nameTc;
          const vInfo = hasAnyVehicle ? state.vehiclePositions.get(stop.seq) : null;

          let vehicleTrackHtml = '';
          if (hasAnyVehicle) {
            const isFirstRow = idx === 0;
            const isLastRow = idx === filteredStops.length - 1;
            const vTooltip = vInfo
              ? (vInfo.status === 'at' ? t('vehicleAtStop') : t('vehicleApproaching', vInfo.mins))
              : '';
            const vIconHtml = vInfo
              ? `<div class="relative z-10 flex flex-col items-center justify-center ${vehicleColorCls} ${vInfo.status === 'at' ? 'vehicle-arriving' : 'vehicle-drive-down'}" title="${escHtml(vTooltip)}">
                  <div class="w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-sm ring-1 ring-current flex items-center justify-center">
                    <i data-lucide="car-front" class="w-3 h-3"></i>
                  </div>
                  <i data-lucide="chevron-down" class="w-2.5 h-2.5 -mt-1 opacity-80"></i>
                </div>`
              : `<span class="relative z-10 w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>`;

            vehicleTrackHtml = `<div class="relative w-6 self-stretch flex items-center justify-center shrink-0">
              <div class="absolute left-1/2 -translate-x-1/2 w-0.5 bg-slate-200 dark:bg-slate-700 ${isFirstRow ? 'top-1/2 bottom-0' : (isLastRow ? 'top-0 bottom-1/2' : 'inset-y-0')}"></div>
              ${vIconHtml}
            </div>`;
          }

          const fareFormatted = formatFareVal(stop.fare);
          const holFormatted = formatFareVal(stop.fareHoliday);
          const isTerminus = stop.seq === lastSeq && !fareFormatted;
          let fareBadgeHtml = '';
          if (fareFormatted) {
            fareBadgeHtml = `<span class="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0" title="${holFormatted ? `${t('holidayFare')} ${holFormatted}` : ''}">${escHtml(fareFormatted)}${holFormatted ? `<span class="text-[9px] font-normal opacity-80 ml-0.5">/${escHtml(holFormatted)}</span>` : ''}</span>`;
          } else if (isTerminus) {
            fareBadgeHtml = `<span class="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 shrink-0">${escHtml(t('terminusStop'))}</span>`;
          }

          return `<div class="stop-item ${isExpanded ? 'bg-sky-50/40 dark:bg-sky-950/20' : (idx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent')}">
            <div class="px-3 py-1.5 flex items-center justify-between gap-2">
              ${vehicleTrackHtml}
              <button type="button" data-stop-seq="${stop.seq}" title="${escHtml(t('tripleTapTooltip'))}" class="stop-toggle-btn stop-name-trigger flex-1 text-left flex items-center gap-2 min-w-0 group">
                <span class="w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center shrink-0 transition ${isExpanded ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-sky-100 dark:group-hover:bg-sky-900/50'}">${stop.seq}</span>
                <div class="min-w-0 leading-tight">
                  <div class="text-[13px] font-semibold truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">${escHtml(stopName)}</div>
                  ${stopSub && stopSub !== stopName ? `<div class="text-[10px] text-slate-400 truncate">${escHtml(stopSub)}</div>` : ''}
                </div>
              </button>

              <div class="flex items-center gap-0.5 sm:gap-1 shrink-0">
                ${fareBadgeHtml}
                <button type="button" data-stop-routes-seq="${stop.seq}" title="${state.lang === 'tc' ? '查看該站其他路線' : 'Other routes at this stop'}"
                  class="stop-routes-btn p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition">
                  <i data-lucide="info" class="w-3.5 h-3.5"></i>
                </button>
                <button type="button" data-star-seq="${stop.seq}" title="${starred ? t('removedBookmark') : t('addedBookmark')}"
                  class="stop-star-btn p-1 rounded-md hover:bg-amber-50 dark:hover:bg-amber-950/40 transition ${starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'}">
                  <i data-lucide="star" class="w-3.5 h-3.5 ${starred ? 'fill-amber-400' : ''}"></i>
                </button>
                <button type="button" data-stop-seq="${stop.seq}" aria-label="展開到站時間"
                  class="stop-toggle-btn p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>

            ${isExpanded ? `
              <div class="px-3 pb-2 animate-fade-in">
                <div class="${hasAnyVehicle ? 'ml-14' : 'ml-7'} p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
                  ${renderEtaChipsHtml(etaRec)}
                </div>
              </div>
            ` : ''}
          </div>`;
        }).join('');

        lucide.createIcons();
      }

      function renderMtrBookmarkEtaHtml(bm, etaRec) {
        if (!etaRec || etaRec.loading) {
          return `<div class="flex items-center gap-2 text-xs text-slate-400 py-1">
            <span class="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
            <span>${escHtml(t('loadingEta'))}</span>
          </div>`;
        }
        if (etaRec.error) {
          return `<div class="text-xs text-rose-600 dark:text-rose-400 py-1">${escHtml(etaRec.error)}</div>`;
        }
        if ((!etaRec.up || etaRec.up.length === 0) && (!etaRec.down || etaRec.down.length === 0)) {
          return `<div class="text-xs text-slate-400 py-1">${escHtml(t('mtrNoTrain'))}</div>`;
        }
        const upTitle = state.lang === 'tc' ? (bm.upTc || '上行') : (bm.upEn || 'UP');
        const downTitle = state.lang === 'tc' ? (bm.downTc || '下行') : (bm.downEn || 'DOWN');
        const col = bm.lineColor || '#4F46E5';
        return `
          ${etaRec.isdelay ? `<div class="mb-1 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-semibold">${escHtml(t('mtrDelayWarn'))}</div>` : ''}
          <div class="space-y-1.5">
            ${renderMtrDirectionBlock(upTitle, etaRec.up, col)}
            ${renderMtrDirectionBlock(downTitle, etaRec.down, col)}
          </div>
          ${etaRec.updatedAt ? `<div class="mt-1 text-[10px] text-slate-400 font-mono text-right">${escHtml(t('updatedAt'))} ${escHtml(etaRec.updatedAt)}</div>` : ''}
        `;
      }

      function renderBookmarkCardHtml(bm, idx, total, allowReorder) {
        const etaRec = state.bookmarkEtas.get(bm.id);
        const stopName = state.lang === 'tc' ? (bm.stopNameTc || bm.stopNameEn) : (bm.stopNameEn || bm.stopNameTc);
        const destName = state.lang === 'tc' ? (bm.destTc || bm.destEn) : (bm.destEn || bm.destTc);
        const regs = Array.isArray(bm.regions) && bm.regions.length > 0 ? bm.regions : inferRegions(bm);
        const isFirst = idx === 0;
        const isLast = idx === total - 1;
        const mtrLineLbl = bm.op === 'MTR' ? (state.lang === 'tc' ? bm.lineNameTc : bm.lineNameEn) : '';

        const dblHint = state.lang === 'tc' ? '雙按查看路線與車站詳情' : 'Double-tap to view route & stop details';
        return `<div data-bm-card="${escHtml(bm.id)}" title="${escHtml(dblHint)}" style="touch-action:manipulation;" class="bm-card cursor-pointer select-none transition active:scale-[0.99] ${idx % 2 === 1 ? 'bg-slate-100/90 dark:bg-slate-800/70' : 'bg-transparent dark:bg-slate-900/40'} rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 p-2.5 shadow-xs flex flex-col justify-between gap-1.5">
          <div>
            <div class="flex items-center justify-between gap-1.5">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <span class="text-lg font-extrabold font-mono leading-none">${escHtml(bm.op === 'MTR' ? bm.staCode : bm.route)}</span>
                ${((bm.op === 'KMB' || bm.op === 'CTB') && state.jointRoutesSet && state.jointRoutesSet.has(String(bm.route || '').toUpperCase()))
                  ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200 tracking-wide">${state.lang === 'tc' ? '九巴/城巴' : 'KMB/CTB'}</span>`
                  : getOpBadgeHtml(bm.op, bm.region, bm.lineColor, mtrLineLbl)}
                ${formatFareVal(bm.fare) ? `<span class="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">${escHtml(formatFareVal(bm.fare))}</span>` : ''}
              </div>
              <div class="flex items-center gap-0.5 shrink-0">
                ${allowReorder ? `
                  <button type="button" data-move-up="${escHtml(bm.id)}" title="${escHtml(t('moveUp'))}" ${isFirst ? 'disabled' : ''}
                    class="bm-move-up p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 disabled:opacity-25 disabled:pointer-events-none transition">
                    <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" data-move-down="${escHtml(bm.id)}" title="${escHtml(t('moveDown'))}" ${isLast ? 'disabled' : ''}
                    class="bm-move-down p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 disabled:opacity-25 disabled:pointer-events-none transition">
                    <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                  </button>
                ` : ''}
                <button type="button" data-remove-bm="${escHtml(bm.id)}" title="${escHtml(t('remove'))}"
                  class="bm-remove-btn p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
            <div class="mt-1 flex items-baseline justify-between gap-2">
              <button type="button" data-bm-map="${escHtml(bm.id)}" title="${escHtml(t('tripleTapTooltip'))}"
                class="bm-stop-name text-left text-[13px] font-bold text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 leading-tight truncate transition">
                ${escHtml(stopName)}
              </button>
              ${destName ? `<span class="text-[11px] font-semibold text-blue-600 dark:text-blue-400 truncate shrink-0 max-w-[45%]">${escHtml(t('toPrefix'))}${escHtml(destName)}</span>` : ''}
            </div>
          </div>

          <div class="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            ${bm.op === 'MTR' ? renderMtrBookmarkEtaHtml(bm, etaRec) : renderEtaChipsHtml(etaRec || { loading: true })}
          </div>
        </div>`;
      }

      function renderBookmarksView() {
        const emptyEl = document.getElementById('bookmarks-empty');
        const controlsEl = document.getElementById('bookmarks-controls');
        const gridEl = document.getElementById('bookmarks-grid');
        if (!gridEl || !emptyEl || !controlsEl) return;
        const groupLbl = document.getElementById('bm-group-label');

        if (groupLbl) {
          groupLbl.textContent = state.bmGroupMode === 'region'
            ? t('groupByRegion')
            : (state.bmGroupMode === 'op' ? t('groupByOp') : t('groupCustom'));
        }

        if (state.bookmarks.length === 0) {
          emptyEl.classList.remove('hidden');
          controlsEl.classList.add('hidden');
          gridEl.innerHTML = '';
          lucide.createIcons();
          return;
        }

        emptyEl.classList.add('hidden');
        controlsEl.classList.remove('hidden');

        const filtered = getFilteredBookmarks();
        if (filtered.length === 0) {
          gridEl.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-400">${escHtml(t('noBmMatch'))}</div>`;
          lucide.createIcons();
          return;
        }

        if (state.bmGroupMode === 'custom') {
          gridEl.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            ${filtered.map((bm, i) => renderBookmarkCardHtml(bm, i, filtered.length, true)).join('')}
          </div>`;
        } else if (state.bmGroupMode === 'region') {
          const order = ['KLN', 'HKI', 'NT'];
          const sections = order.map(reg => {
            const items = filtered.filter(bm => {
              const regs = getBookmarkRemainingRegions(bm);
              return regs[0] === reg;
            });
            if (items.length === 0) return '';
            return `<div>
              <div class="flex items-center gap-1.5 mb-1.5 px-1">
                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${escHtml(getRegionLabel(reg))}</span>
                <span class="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">${items.length}</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                ${items.map((bm, i) => renderBookmarkCardHtml(bm, i, items.length, false)).join('')}
              </div>
            </div>`;
          }).filter(Boolean).join('');
          gridEl.innerHTML = sections;
        } else {
          const opOrder = [
            { id: 'KMB', label: t('opKmb') },
            { id: 'CTB', label: t('opCtb') },
            { id: 'GMB', label: t('opGmb') },
            { id: 'MTR', label: t('opMtr') },
          ];
          const sections = opOrder.map(opObj => {
            const items = filtered.filter(bm => bm.op === opObj.id);
            if (items.length === 0) return '';
            return `<div>
              <div class="flex items-center gap-1.5 mb-1.5 px-1">
                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${escHtml(opObj.label)}</span>
                <span class="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">${items.length}</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                ${items.map((bm, i) => renderBookmarkCardHtml(bm, i, items.length, false)).join('')}
              </div>
            </div>`;
          }).filter(Boolean).join('');
          gridEl.innerHTML = sections;
        }

        lucide.createIcons();
      }

      // =========================================================================
      // MTR HEAVY RAIL FUNCTIONS & RENDERING
      // =========================================================================
      function getMtrStationName(code) {
        const info = MTR_STATION_NAMES.get(code);
        if (!info) return code;
        return state.lang === 'tc' ? info.tc : info.en;
      }

      function renderMtrLinesList() {
        const container = document.getElementById('mtr-lines-list');
        if (!container) return;
        const q = state.mtrSearchQuery.trim().toLowerCase();

        const matchedLines = MTR_LINES.filter(ln => {
          if (!q) return true;
          if (ln.code.toLowerCase().includes(q) || ln.nameTc.toLowerCase().includes(q) || ln.nameEn.toLowerCase().includes(q)) return true;
          return ln.stations.some(([c, tc, en]) => c.toLowerCase().includes(q) || tc.toLowerCase().includes(q) || en.toLowerCase().includes(q));
        });

        if (matchedLines.length === 0) {
          container.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">${escHtml(t('noRouteMatch'))}</div>`;
          return;
        }

        container.innerHTML = matchedLines.map((ln, lnIdx) => {
          const isSelected = state.selectedMtrLine === ln.code;
          const title = state.lang === 'tc' ? ln.nameTc : ln.nameEn;
          const firstSta = ln.stations[0];
          const lastSta = ln.stations[ln.stations.length - 1];
          const spanText = state.lang === 'tc' ? `${firstSta[1]} ↔ ${lastSta[1]}` : `${firstSta[2]} ↔ ${lastSta[2]}`;

          let matchedChips = '';
          if (q) {
            const hits = ln.stations.filter(([c, tc, en]) => tc.toLowerCase().includes(q) || en.toLowerCase().includes(q) || c.toLowerCase().includes(q)).slice(0, 4);
            if (hits.length > 0) {
              matchedChips = `<div class="mt-1 flex flex-wrap gap-1">${hits.map(([c, tc, en]) => `<span class="px-1.5 py-0.2 rounded text-[10px] font-medium bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">${escHtml(state.lang === 'tc' ? tc : en)}</span>`).join('')}</div>`;
            }
          }

          return `<button type="button" data-mtr-line="${ln.code}"
            class="mtr-line-row w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${isSelected ? 'bg-sky-50/80 dark:bg-sky-950/40 ring-1 ring-inset ring-sky-500/30' : (lnIdx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent')}">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-2 h-8 rounded-full shrink-0" style="background-color:${ln.color}"></span>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold truncate">${escHtml(title)}</span>
                  <span class="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold text-white shrink-0" style="background-color:${ln.color}">${ln.code}</span>
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">${escHtml(spanText)} • ${ln.stations.length} ${state.lang === 'tc' ? '站' : 'stns'}</div>
                ${matchedChips}
              </div>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0"></i>
          </button>`;
        }).join('');

        lucide.createIcons();
      }

      function selectMtrLine(lineCode, focusStaCode = null) {
        const ln = MTR_LINES.find(l => l.code === lineCode);
        if (!ln) return;
        state.selectedMtrLine = lineCode;
        state.expandedMtrStations.clear();

        document.getElementById('mtr-detail-panel')?.classList.remove('hidden');
        document.getElementById('mtr-empty-state')?.classList.add('hidden');
        document.getElementById('mtr-detail-content')?.classList.remove('hidden');
        if (window.innerWidth < 1024) {
          document.getElementById('mtr-list-panel')?.classList.add('hidden');
        }

        state.mtrMapSelectedSta = focusStaCode || null;
        renderMtrLinesList();
        renderMtrDetailHeader();
        renderMtrStationsList();
        renderMtrRouteMap(true);

        const q = state.mtrSearchQuery.trim().toLowerCase();
        let autoSta = ln.stations[0][0];
        if (focusStaCode && ln.stations.some(([c]) => c === focusStaCode)) {
          autoSta = focusStaCode;
        } else if (q) {
          const hit = ln.stations.find(([c, tc, en]) => tc.toLowerCase().includes(q) || en.toLowerCase().includes(q) || c.toLowerCase().includes(q));
          if (hit) autoSta = hit[0];
        }
        toggleMtrStation(lineCode, autoSta);
        if (focusStaCode) {
          setTimeout(() => {
            const btn = document.querySelector(`#mtr-stations-list [data-mtr-sta="${autoSta}"]`);
            if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 120);
        }
      }

      function renderMtrDetailHeader() {
        const ln = MTR_LINES.find(l => l.code === state.selectedMtrLine);
        if (!ln || !document.getElementById('mtr-detail-name')) return;
        document.getElementById('mtr-detail-color-bar').style.backgroundColor = ln.color;
        document.getElementById('mtr-detail-name').textContent = state.lang === 'tc' ? ln.nameTc : ln.nameEn;
        const codeEl = document.getElementById('mtr-detail-code');
        codeEl.textContent = ln.code;
        codeEl.style.backgroundColor = ln.color;
        const firstSta = ln.stations[0];
        const lastSta = ln.stations[ln.stations.length - 1];
        document.getElementById('mtr-detail-termini').textContent = state.lang === 'tc'
          ? `${firstSta[1]} ↔ ${lastSta[1]}`
          : `${firstSta[2]} ↔ ${lastSta[2]}`;
        document.getElementById('mtr-station-count').textContent = t('mtrStationsCount', ln.stations.length);

        const dirEl = document.getElementById('mtr-directions');
        if (dirEl) {
          const upLbl = state.lang === 'tc' ? ln.upTc : ln.upEn;
          const downLbl = state.lang === 'tc' ? ln.downTc : ln.downEn;
          const isUp = state.mtrDirection !== 'DOWN';
          dirEl.innerHTML = [
            { dir: 'UP', lbl: upLbl, active: isUp },
            { dir: 'DOWN', lbl: downLbl, active: !isUp },
          ].map(d => `<button type="button" data-mtr-dir="${d.dir}" title="${escHtml(d.lbl)}"
            class="mtr-dir-btn w-full text-left truncate px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold leading-tight transition border ${d.active
              ? 'text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}"
            ${d.active ? `style="background-color:${ln.color};border-color:${ln.color}"` : ''}>
            ${escHtml(d.lbl)}
          </button>`).join('');
        }
      }

      async function fetchMtrStationSchedule(lineCode, staCode) {
        const key = `${lineCode}-${staCode}`;
        state.mtrSchedules.set(key, { loading: true, error: null, isdelay: false, up: [], down: [], updatedAt: '' });
        renderMtrStationsList();

        if (state.demoMode) {
          const ln = MTR_LINES.find(l => l.code === lineCode);
          const upDest = ln ? ln.stations[ln.stations.length - 1][0] : staCode;
          const downDest = ln ? ln.stations[0][0] : staCode;
          const now = Date.now();
          const fmt = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
          state.mtrSchedules.set(key, {
            loading: false, error: null, isdelay: false,
            updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            up: [
              { dest: upDest, plat: '1', ttnt: '2', clock: fmt(now + 120000), route: '' },
              { dest: upDest, plat: '1', ttnt: '6', clock: fmt(now + 360000), route: '' },
            ],
            down: [
              { dest: downDest, plat: '2', ttnt: '1', clock: fmt(now + 60000), route: '' },
              { dest: downDest, plat: '2', ttnt: '5', clock: fmt(now + 300000), route: '' },
            ],
          });
          renderMtrStationsList();
          return;
        }

        try {
          const json = await fetchJson(API.MTR_SCHEDULE(lineCode, staCode), 10000);
          const payload = json?.data?.[key] || {};
          const parseList = (arr) => (Array.isArray(arr) ? arr : []).slice(0, 4).map(tr => {
            const timeStr = String(tr.time || '');
            const clock = timeStr.length >= 16 ? timeStr.slice(11, 16) : '';
            return {
              dest: String(tr.dest || ''),
              plat: String(tr.plat || ''),
              ttnt: String(tr.ttnt ?? ''),
              clock,
              route: String(tr.route || ''),
            };
          });

          state.mtrSchedules.set(key, {
            loading: false,
            error: null,
            isdelay: json?.isdelay === 'Y',
            up: parseList(payload.UP),
            down: parseList(payload.DOWN),
            updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          });
        } catch (err) {
          state.mtrSchedules.set(key, {
            loading: false, error: t('etaError'), isdelay: false, up: [], down: [], updatedAt: '',
          });
        }
        renderMtrStationsList();
      }

      async function toggleMtrStation(lineCode, staCode, forceOpen = false) {
        const key = `${lineCode}-${staCode}`;
        if (state.expandedMtrStations.has(key) && !forceOpen) {
          state.expandedMtrStations.delete(key);
          renderMtrStationsList();
          return;
        }
        state.expandedMtrStations.add(key);
        focusMtrMapStation(staCode);
        await fetchMtrStationSchedule(lineCode, staCode);
      }

      async function refreshExpandedMtrStations() {
        if (!state.selectedMtrLine || state.expandedMtrStations.size === 0) return;
        const icon = document.getElementById('icon-refresh-mtr');
        if (icon) icon.classList.add('animate-spin');
        const tasks = Array.from(state.expandedMtrStations).map(k => {
          const [lineCode, staCode] = k.split('-');
          return fetchMtrStationSchedule(lineCode, staCode);
        });
        await Promise.allSettled(tasks);
        if (icon) icon.classList.remove('animate-spin');
      }

      function renderMtrDirectionBlock(title, trains, lineColor) {
        if (!trains || trains.length === 0) return '';
        const rows = trains.map((tr, idx) => {
          const mins = parseInt(tr.ttnt, 10);
          const etaLabel = Number.isNaN(mins)
            ? tr.clock
            : (mins <= 0 ? t('arriving') : `${mins}${t('minUnit')}`);
          const destName = getMtrStationName(tr.dest);
          return `<div class="flex items-center justify-between py-0.5 gap-2 text-xs">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="px-1.5 py-0.2 rounded text-[10px] font-bold text-white shrink-0" style="background-color:${lineColor}">${escHtml(t('mtrPlatform', tr.plat))}</span>
              <span class="font-semibold truncate">${escHtml(t('toPrefix'))}${escHtml(destName)}</span>
              ${tr.route === 'RAC' ? `<span class="px-1 py-0.2 rounded text-[9px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">${escHtml(t('mtrViaRacecourse'))}</span>` : ''}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="${idx === 0 ? 'font-extrabold text-sky-600 dark:text-sky-400 text-sm' : 'font-bold text-slate-700 dark:text-slate-200'} tabular-nums">${escHtml(etaLabel)}</span>
              ${tr.clock ? `<span class="text-[10px] font-mono text-slate-400">${escHtml(tr.clock)}</span>` : ''}
            </div>
          </div>`;
        }).join('');

        return `<div>
          <div class="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">${escHtml(title)}</div>
          <div class="divide-y divide-slate-100 dark:divide-slate-800/70">${rows}</div>
        </div>`;
      }

      function renderMtrStationsList() {
        const container = document.getElementById('mtr-stations-list');
        const ln = MTR_LINES.find(l => l.code === state.selectedMtrLine);
        if (!container || !ln) return;

        const isDown = state.mtrDirection === 'DOWN';
        const orderedStations = isDown ? ln.stations.slice().reverse() : ln.stations;

        container.innerHTML = orderedStations.map(([code, tc, en], idx) => {
          const key = `${ln.code}-${code}`;
          const isExpanded = state.expandedMtrStations.has(key);
          const sched = state.mtrSchedules.get(key);
          const isFirst = idx === 0;
          const isLast = idx === orderedStations.length - 1;
          const name = state.lang === 'tc' ? tc : en;
          const sub = state.lang === 'tc' ? en : tc;
          const starred = isMtrBookmarked(ln.code, code);
          const interchanges = getMtrInterchangeLines(code, ln.code);
          const isInterchange = interchanges.length > 0;

          let schedHtml = '';
          if (isExpanded) {
            if (!sched || sched.loading) {
              schedHtml = `<div class="flex items-center gap-2 text-xs text-slate-400 py-1">
                <span class="w-3.5 h-3.5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></span>
                <span>${escHtml(t('loadingEta'))}</span>
              </div>`;
            } else if (sched.error) {
              schedHtml = `<div class="text-xs text-rose-600 dark:text-rose-400 py-1">${escHtml(sched.error)}</div>`;
            } else {
              const dirTitle = isDown
                ? (state.lang === 'tc' ? ln.downTc : ln.downEn)
                : (state.lang === 'tc' ? ln.upTc : ln.upEn);
              const dirTrains = isDown ? sched.down : sched.up;
              if (!dirTrains || dirTrains.length === 0) {
                schedHtml = `<div class="text-xs text-slate-400 py-1">${escHtml(t('mtrNoTrain'))}</div>`;
              } else {
                schedHtml = `
                  ${sched.isdelay ? `<div class="mb-1.5 px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">${escHtml(t('mtrDelayWarn'))}</div>` : ''}
                  <div>${renderMtrDirectionBlock(dirTitle, dirTrains, ln.color)}</div>
                  ${sched.updatedAt ? `<div class="mt-1 text-[10px] text-slate-400 font-mono text-right">${escHtml(t('updatedAt'))} ${escHtml(sched.updatedAt)}</div>` : ''}
                `;
              }
            }
          }

          // Multi-color station line node for interchange stations
          const lineNodeHtml = isInterchange
            ? `<div class="relative z-10 flex items-center justify-center">
                 <span class="w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 border-[2.5px] shadow-xs" style="border-color:${ln.color};box-shadow:0 0 0 2px ${interchanges[0].line.color}"></span>
               </div>`
            : `<span class="relative z-10 w-3 h-3 rounded-full bg-white dark:bg-slate-900 border-2" style="border-color:${ln.color}"></span>`;

          const interchangeDotsHtml = isInterchange
            ? `<div class="flex items-center gap-1 flex-wrap">${interchanges.map(ic =>
                `<span title="${escHtml(state.lang === 'tc' ? ic.line.nameTc : ic.line.nameEn)}" class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white leading-none" style="background-color:${ic.line.color}">${escHtml(state.lang === 'tc' ? ic.line.nameTc.replace('綫', '') : ic.line.code)}</span>`
              ).join('')}</div>`
            : '';

          const infoBtnHtml = isInterchange
            ? `<button type="button" data-mtr-info="${code}" title="${state.lang === 'tc' ? '查看該轉車站其他港鐵路線' : 'Other MTR lines at this interchange'}"
                 class="mtr-info-btn p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition">
                 <i data-lucide="info" class="w-3.5 h-3.5"></i>
               </button>`
            : '';

          return `<div class="${isExpanded ? 'bg-sky-50/40 dark:bg-sky-950/20' : (idx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent')}">
            <div class="px-3 py-1.5 flex items-center justify-between gap-2">
              <div class="relative w-5 self-stretch flex items-center justify-center shrink-0">
                <div class="absolute left-1/2 -translate-x-1/2 w-1 ${isFirst ? 'top-1/2 bottom-0' : (isLast ? 'top-0 bottom-1/2' : 'inset-y-0')}" style="background-color:${ln.color}"></div>
                ${lineNodeHtml}
              </div>

              <button type="button" data-mtr-sta="${code}" title="${escHtml(t('tripleTapTooltip'))}"
                class="mtr-sta-btn flex-1 text-left flex items-center justify-between gap-2 min-w-0 group">
                <div class="min-w-0 leading-tight">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[13px] font-semibold truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">${escHtml(name)}</span>
                    ${interchangeDotsHtml}
                  </div>
                  <div class="text-[10px] text-slate-400 truncate">${escHtml(sub)}</div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="text-[10px] font-mono text-slate-400 mr-0.5">${code}</span>
                </div>
              </button>

              <div class="flex items-center gap-0.5 shrink-0">
                ${infoBtnHtml}
                <button type="button" data-mtr-star="${code}" title="${starred ? t('removedBookmark') : t('addedBookmark')}"
                  class="mtr-star-btn p-1 rounded-md hover:bg-amber-50 dark:hover:bg-amber-950/40 transition ${starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'}">
                  <i data-lucide="star" class="w-3.5 h-3.5 ${starred ? 'fill-amber-400' : ''}"></i>
                </button>
                <button type="button" data-mtr-sta="${code}" aria-label="展開列車時間"
                  class="mtr-sta-btn p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>

            ${isExpanded ? `
              <div class="px-3 pb-2 animate-fade-in">
                <div class="ml-7 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
                  ${schedHtml}
                </div>
              </div>
            ` : ''}
          </div>`;
        }).join('');

        lucide.createIcons();
      }

      function updateBookmarkBadge() {
        const badge = document.getElementById('bookmark-count-badge');
        if (badge) badge.textContent = String(state.bookmarks.length);
      }

      function updateStatusBanner() {
        const banner = document.getElementById('status-banner');
        const inner = document.getElementById('status-banner-inner');
        const msg = document.getElementById('status-banner-msg');
        const dot = document.getElementById('live-indicator-dot');
        const statusText = document.getElementById('live-status-text');
        const btnDemo = document.getElementById('btn-toggle-demo');

        if (state.demoMode) {
          banner.classList.remove('hidden');
          inner.className = 'rounded-xl px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 border bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200';
          msg.textContent = t('demoBannerStatus');
          dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-500 live-dot';
          statusText.textContent = t('demoBannerStatus');
          btnDemo.textContent = state.lang === 'tc' ? '返回實時連線' : 'Switch to Live';
          return;
        }

        if (state.apiFailedCount > 0) {
          banner.classList.remove('hidden');
          inner.className = 'rounded-xl px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 border bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200';
          msg.textContent = t('apiPartialWarn');
          dot.className = 'w-1.5 h-1.5 rounded-full bg-rose-500';
          statusText.textContent = state.lang === 'tc' ? '部分連線異常' : 'Partial API Error';
          btnDemo.textContent = state.lang === 'tc' ? '示範模式' : 'Demo Mode';
          return;
        }

        banner.classList.add('hidden');
        dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-500 live-dot';
        statusText.textContent = t('liveConnected');
      }

      function applyLanguageToDom() {
        document.getElementById('app-title').textContent = t('appTitle');
        document.getElementById('btn-lang').textContent = state.lang === 'tc' ? 'EN' : '繁中';
        const _si = document.getElementById('search-input'); if (_si) _si.placeholder = t('searchPlaceholder');
        const _sfi = document.getElementById('stop-filter-input'); if (_sfi) _sfi.placeholder = t('stopFilterPlaceholder');
        const mtrSearchEl = document.getElementById('mtr-search-input');
        if (mtrSearchEl) mtrSearchEl.placeholder = t('mtrSearchPlaceholder');
        const nbPlaceInput = document.getElementById('nearby-place-name-input');
        if (nbPlaceInput) nbPlaceInput.placeholder = t('nearbyPlaceNamePlaceholder');
        const nbSearchInput = document.getElementById('nearby-place-search-input');
        if (nbSearchInput) nbSearchInput.placeholder = t('nearbySearchPlacePlaceholder');
        const _bgs = document.getElementById('btn-go-search'); if (_bgs) _bgs.textContent = t('goSearch');
        updateRouteMapLanguage();

        document.querySelectorAll('[data-i18n]').forEach(el => {
          const key = el.getAttribute('data-i18n');
          if (key) el.textContent = t(key);
        });

        updateStatusBanner();
        renderRouteList();
        if (state.selectedRoute) {
          renderRouteDetailHeader();
          renderStopsList();
        }
        renderMtrLinesList();
        if (state.selectedMtrLine) {
          renderMtrDetailHeader();
          renderMtrStationsList();
        }
        if (state.activeTab === 'bookmarks') {
          renderBookmarksView();
        }
        if (state.activeTab === 'nearby') {
          renderNearbyView();
        }
      }

      function applyTheme() {
        const html = document.documentElement;
        const icon = document.getElementById('icon-theme');
        if (state.darkMode) {
          html.classList.add('dark');
          if (icon) icon.setAttribute('data-lucide', 'sun');
        } else {
          html.classList.remove('dark');
          if (icon) icon.setAttribute('data-lucide', 'moon');
        }
        lucide.createIcons();
      }

      function switchTab(tab) {
        if (tab !== CURRENT_PAGE && PAGE_FILES[tab]) {
          window.location.href = PAGE_FILES[tab];
          return;
        }
        state.activeTab = tab;
        const tabSearch = document.getElementById('tab-search');
        const tabMtr = document.getElementById('tab-mtr');
        const tabBm = document.getElementById('tab-bookmarks');
        const tabNearby = document.getElementById('tab-nearby');
        const viewSearch = document.getElementById('view-search');
        const viewMtr = document.getElementById('view-mtr');
        const viewBm = document.getElementById('view-bookmarks');
        const viewNearby = document.getElementById('view-nearby');

        const activeCls = 'relative px-1 sm:px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-sky-600 dark:text-sky-400 flex items-center justify-center gap-1 sm:gap-1.5 border-b-2 border-sky-600 dark:border-sky-400 transition whitespace-nowrap min-w-0';
        const inactiveCls = 'relative px-1 sm:px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center justify-center gap-1 sm:gap-1.5 border-b-2 border-transparent transition whitespace-nowrap min-w-0';

        if (tabSearch) { tabSearch.className = tab === 'search' ? activeCls : inactiveCls; tabSearch.setAttribute('aria-selected', tab === 'search' ? 'true' : 'false'); }
        if (tabMtr) { tabMtr.className = tab === 'mtr' ? activeCls : inactiveCls; tabMtr.setAttribute('aria-selected', tab === 'mtr' ? 'true' : 'false'); }
        if (tabBm) { tabBm.className = tab === 'bookmarks' ? activeCls : inactiveCls; tabBm.setAttribute('aria-selected', tab === 'bookmarks' ? 'true' : 'false'); }
        if (tabNearby) {
          tabNearby.className = tab === 'nearby' ? activeCls : inactiveCls;
          tabNearby.setAttribute('aria-selected', tab === 'nearby' ? 'true' : 'false');
        }

        if (viewSearch) viewSearch.classList.toggle('hidden', tab !== 'search');
        if (viewMtr) viewMtr.classList.toggle('hidden', tab !== 'mtr');
        if (viewBm) viewBm.classList.toggle('hidden', tab !== 'bookmarks');
        if (viewNearby) viewNearby.classList.toggle('hidden', tab !== 'nearby');

        if (tab === 'mtr') {
          renderMtrLinesList();
          if (state.selectedMtrLine) renderMtrStationsList();
        } else if (tab === 'bookmarks') {
          renderBookmarksView();
          refreshAllBookmarkEtas();
        } else if (tab === 'nearby') {
          initNearbyMapIfNeeded();
          if (state.nearbyStopsCatalog.length === 0) {
            buildNearbyFallbackCatalog();
            if (!state.demoMode && (state.fareDbStatus === 'idle' || state.fareDbStatus === 'failed')) {
              state.fareDbStatus = 'idle';
              loadFareDatabase();
            }
          }
          renderNearbyView();
          setTimeout(() => {
            if (nearbyMap) nearbyMap.invalidateSize();
          }, 120);
        }
      }

      // =========================================================================
      // TIMERS (Auto-refresh 30s & Live HK Clock)
      // =========================================================================
      function startTimers() {
        if (refreshTimerId) clearInterval(refreshTimerId);
        if (clockTimerId) clearInterval(clockTimerId);

        const updateClock = () => {
          const el = document.getElementById('hk-clock');
          if (el) {
            el.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          }
        };
        updateClock();
        clockTimerId = setInterval(updateClock, 1000);

        refreshTimerId = setInterval(() => {
          if (!state.autoRefresh) return;
          state.countdown -= 1;
          if (state.countdown <= 0) {
            state.countdown = 30;
            if (state.activeTab === 'search') {
              refreshAllExpandedStops();
            } else if (state.activeTab === 'mtr') {
              refreshExpandedMtrStations();
            } else if (state.activeTab === 'bookmarks') {
              refreshAllBookmarkEtas();
            }
          }
          const cdEl = document.getElementById('auto-refresh-countdown');
          if (cdEl) cdEl.textContent = `${state.countdown}s`;
        }, 1000);
      }

      // =========================================================================
      // EVENT LISTENERS
      // =========================================================================
      function bindEvents() {
        // Tabs
        // tab-search uses native <a href> navigation
        // tab-mtr uses native <a href> navigation
        // tab-bookmarks uses native <a href> navigation

        // MTR search, line list, station list, back & refresh
        const mtrInput = document.getElementById('mtr-search-input');
        const mtrClear = document.getElementById('btn-clear-mtr-search');
        mtrInput?.addEventListener('input', (e) => {
          state.mtrSearchQuery = e.target.value;
          mtrClear.classList.toggle('hidden', e.target.value.length === 0);
          renderMtrLinesList();
        });
        mtrClear?.addEventListener('click', () => {
          mtrInput.value = '';
          state.mtrSearchQuery = '';
          mtrClear.classList.add('hidden');
          renderMtrLinesList();
          mtrInput.focus();
        });
        onEl('mtr-lines-list', 'click', (e) => {
          const row = e.target.closest('.mtr-line-row');
          if (!row) return;
          const code = row.getAttribute('data-mtr-line');
          if (code) selectMtrLine(code);
        });
        onEl('btn-mtr-back', 'click', () => {
          document.getElementById('mtr-list-panel')?.classList.remove('hidden');
          document.getElementById('mtr-detail-panel')?.classList.add('hidden');
        });
        document.getElementById('mtr-directions')?.addEventListener('click', (e) => {
          const btn = e.target.closest('.mtr-dir-btn');
          if (!btn) return;
          const dir = btn.getAttribute('data-mtr-dir');
          if (!dir || dir === state.mtrDirection) return;
          state.mtrDirection = dir;
          renderMtrDetailHeader();
          renderMtrStationsList();
          drawMtrMapStationMarkers();
        });
        document.getElementById('btn-mtr-map-fit')?.addEventListener('click', () => {
          fitMtrMapBounds();
        });
        document.getElementById('btn-mtr-map-size')?.addEventListener('click', () => {
          state.mtrMapExpanded = !state.mtrMapExpanded;
          const wrap = document.getElementById('mtr-map-wrap');
          if (wrap) {
            wrap.classList.toggle('h-44', !state.mtrMapExpanded);
            wrap.classList.toggle('sm:h-56', !state.mtrMapExpanded);
            wrap.classList.toggle('h-72', state.mtrMapExpanded);
            wrap.classList.toggle('sm:h-80', state.mtrMapExpanded);
          }
          setTimeout(() => { if (mtrMap) mtrMap.invalidateSize(); }, 220);
        });
        document.getElementById('btn-mtr-map-hide')?.addEventListener('click', () => {
          state.mtrMapCollapsed = true;
          document.getElementById('mtr-map-wrap')?.classList.add('hidden');
          document.getElementById('btn-mtr-map-show')?.classList.remove('hidden');
        });
        document.getElementById('btn-mtr-map-show')?.addEventListener('click', () => {
          state.mtrMapCollapsed = false;
          document.getElementById('mtr-map-wrap')?.classList.remove('hidden');
          document.getElementById('btn-mtr-map-show')?.classList.add('hidden');
          renderMtrRouteMap(true);
        });
        onEl('mtr-stations-list', 'click', (e) => {
          if (!state.selectedMtrLine) return;
          const infoBtn = e.target.closest('.mtr-info-btn');
          if (infoBtn) {
            const staCode = infoBtn.getAttribute('data-mtr-info');
            if (staCode) openMtrInterchangeModal(staCode, state.selectedMtrLine);
            return;
          }
          const starBtn = e.target.closest('.mtr-star-btn');
          if (starBtn) {
            const staCode = starBtn.getAttribute('data-mtr-star');
            if (staCode) toggleMtrBookmark(state.selectedMtrLine, staCode);
            return;
          }
          const chevBtn = e.target.closest('.mtr-sta-chevron');
          if (chevBtn) {
            const staCode = chevBtn.getAttribute('data-mtr-sta');
            if (staCode) toggleMtrStation(state.selectedMtrLine, staCode);
            return;
          }
          const btn = e.target.closest('.mtr-sta-btn');
          if (!btn) return;
          const staCode = btn.getAttribute('data-mtr-sta');
          if (!staCode) return;
          const info = MTR_STATION_NAMES.get(staCode);
          if (registerStopTap(`mtr|${state.selectedMtrLine}|${staCode}`)) {
            openStopInGoogleMaps({
              nameTc: `${info?.tc || staCode}港鐵站`,
              nameEn: `${info?.en || staCode} MTR Station`,
              lat: null,
              lng: null,
            });
            return;
          }
          toggleMtrStation(state.selectedMtrLine, staCode);
        });
        onEl('btn-go-search', 'click', () => switchTab('search'));

        // Theme & Language
        onEl('btn-theme', 'click', () => {
          state.darkMode = !state.darkMode;
          safeSetStorage(STORAGE_KEYS.THEME, state.darkMode);
          applyTheme();
        });

        onEl('btn-lang', 'click', () => {
          state.lang = state.lang === 'tc' ? 'en' : 'tc';
          safeSetStorage(STORAGE_KEYS.LANG, state.lang);
          applyLanguageToDom();
        });

        // Top 30s auto-refresh button: tap to refresh immediately and reset 30s countdown
        onEl('btn-auto-refresh', 'click', async () => {
          state.autoRefresh = true;
          state.countdown = 30;
          const cdEl = document.getElementById('auto-refresh-countdown');
          const iconEl = document.getElementById('icon-auto-refresh');
          if (cdEl) cdEl.textContent = '30s';
          if (iconEl) iconEl.classList.add('animate-spin');

          try {
            if (state.activeTab === 'search') {
              await refreshAllExpandedStops();
            } else if (state.activeTab === 'mtr') {
              await refreshExpandedMtrStations();
            } else if (state.activeTab === 'bookmarks') {
              await refreshAllBookmarkEtas();
            } else if (state.activeTab === 'nearby') {
              renderNearbyView();
            }
          } finally {
            if (iconEl) setTimeout(() => iconEl.classList.remove('animate-spin'), 350);
          }
          showToast(state.lang === 'tc' ? '已立即更新資料' : 'Data refreshed');
        });

        // Status banner actions
        onEl('btn-retry-live', 'click', () => {
          state.demoMode = false;
          loadAllRoutes();
        });
        onEl('btn-toggle-demo', 'click', () => {
          state.demoMode = !state.demoMode;
          state.selectedRoute = null;
          document.getElementById('detail-content')?.classList.add('hidden');
          document.getElementById('detail-empty-state')?.classList.remove('hidden');
          loadAllRoutes();
        });

        // Search input
        const searchInput = document.getElementById('search-input');
        const clearBtn = document.getElementById('btn-clear-search');
        const syncSearch = (val) => {
          state.searchQuery = val;
          state.displayLimit = 60;
          clearBtn.classList.toggle('hidden', val.length === 0);
          renderRouteList();
        };
        searchInput?.addEventListener('input', (e) => syncSearch(e.target.value));
        clearBtn?.addEventListener('click', () => {
          searchInput.value = '';
          syncSearch('');
          searchInput.focus();
        });

        // Quick Keypad toggle & buttons
        onEl('btn-keypad-toggle', 'click', () => {
          const kp = document.getElementById('keypad-container');
          kp.classList.toggle('hidden');
        });
        onEl('keypad-container', 'click', (e) => {
          const btn = e.target.closest('.kp-btn');
          if (!btn) return;
          const k = btn.getAttribute('data-key');
          if (k === 'CLEAR') {
            searchInput.value = '';
          } else if (k === 'BACK') {
            searchInput.value = searchInput.value.slice(0, -1);
          } else {
            searchInput.value += k;
          }
          syncSearch(searchInput.value);
        });

        // Operator filter pills
        onEl('operator-filters', 'click', (e) => {
          const btn = e.target.closest('.op-pill');
          if (!btn) return;
          const op = btn.getAttribute('data-op');
          state.operatorFilter = op;
          state.displayLimit = 60;

          document.querySelectorAll('.op-pill').forEach(p => {
            const active = p.getAttribute('data-op') === op;
            p.className = active
              ? 'op-pill px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0 transition flex items-center gap-1.5'
              : 'op-pill px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 transition flex items-center gap-1.5';
          });

          renderRouteList();
        });

        // Region filter pills (Applies to KMB, CTB, GMB)
        onEl('region-filters', 'click', (e) => {
          const btn = e.target.closest('.region-pill');
          if (!btn) return;
          const reg = btn.getAttribute('data-region');
          state.gmbRegion = reg;
          state.displayLimit = 60;

          document.querySelectorAll('.region-pill').forEach(p => {
            const active = p.getAttribute('data-region') === reg;
            p.className = active
              ? 'region-pill px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-600 text-white shrink-0 transition'
              : 'region-pill px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 transition';
          });
          renderRouteList();
        });

        // Load More button
        onEl('btn-load-more', 'click', () => {
          state.displayLimit += 80;
          renderRouteList();
        });

        // Route List click (event delegation)
        onEl('route-list', 'click', (e) => {
          const row = e.target.closest('.route-row');
          if (!row) return;
          const key = row.getAttribute('data-route-key');
          const found = state.routes.find(r => r.key === key);
          if (found) {
            selectRoute(found);
            renderRouteList();
          }
        });

        // Quick-pick example route chips on empty detail panel
        onEl('detail-empty-state', 'click', (e) => {
          const chip = e.target.closest('.quick-chip');
          if (!chip) return;
          const code = chip.getAttribute('data-quick-route');
          searchInput.value = code;
          syncSearch(code);
          const match = state.routes.find(r => r.route.toUpperCase() === code.toUpperCase());
          if (match) {
            selectRoute(match);
            renderRouteList();
          }
        });

        // Mobile back button
        onEl('btn-back-list', 'click', () => {
          document.getElementById('search-list-panel')?.classList.remove('hidden');
          document.getElementById('route-detail-panel')?.classList.add('hidden');
        });

        // Route Map controls (Fit, Resize, Collapse/Expand)
        document.getElementById('btn-route-map-fit')?.addEventListener('click', () => {
          fitRouteMapBounds();
        });
        document.getElementById('btn-route-map-size')?.addEventListener('click', () => {
          state.routeMapExpanded = !state.routeMapExpanded;
          const wrap = document.getElementById('route-map-wrap');
          if (wrap) {
            wrap.classList.toggle('h-44', !state.routeMapExpanded);
            wrap.classList.toggle('sm:h-56', !state.routeMapExpanded);
            wrap.classList.toggle('h-72', state.routeMapExpanded);
            wrap.classList.toggle('sm:h-80', state.routeMapExpanded);
          }
          setTimeout(() => {
            if (routeMap) routeMap.invalidateSize();
          }, 220);
        });
        document.getElementById('btn-route-map-hide')?.addEventListener('click', () => {
          state.routeMapCollapsed = true;
          document.getElementById('route-map-wrap')?.classList.add('hidden');
          document.getElementById('btn-route-map-show')?.classList.remove('hidden');
        });
        document.getElementById('btn-route-map-show')?.addEventListener('click', () => {
          state.routeMapCollapsed = false;
          document.getElementById('route-map-wrap')?.classList.remove('hidden');
          document.getElementById('btn-route-map-show')?.classList.add('hidden');
          renderRouteMap(routeLoadSeq, true);
        });

        // Point-to-Point Route Planner controls
        document.getElementById('btn-open-planner')?.addEventListener('click', openPlannerModal);
        document.getElementById('btn-close-planner')?.addEventListener('click', closePlannerModal);
        document.getElementById('planner-modal')?.addEventListener('click', (e) => {
          if (e.target.id === 'planner-modal') closePlannerModal();
        });
        document.getElementById('btn-planner-orig-pin')?.addEventListener('click', () => {
          setPlannerPinMode(plannerPinMode === 'orig' ? null : 'orig');
        });
        document.getElementById('btn-planner-dest-pin')?.addEventListener('click', () => {
          setPlannerPinMode(plannerPinMode === 'dest' ? null : 'dest');
        });
        document.getElementById('btn-planner-orig-gps')?.addEventListener('click', () => {
          if (!navigator.geolocation) {
            showToast(state.lang === 'tc' ? '瀏覽器不支援 GPS 定位' : 'Geolocation not supported');
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setPlannerPoint('orig', {
                name: state.lang === 'tc' ? '目前 GPS 位置' : 'Current GPS Location',
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
              });
              if (plannerOrig && plannerDest) runPointToPointSearch();
            },
            () => showToast(state.lang === 'tc' ? '無法取得 GPS 位置，請在地圖點選' : 'GPS unavailable; tap map instead'),
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
        document.getElementById('btn-planner-swap')?.addEventListener('click', () => {
          const tmp = plannerOrig;
          plannerOrig = plannerDest;
          plannerDest = tmp;
          const oi = document.getElementById('planner-orig-input');
          const di = document.getElementById('planner-dest-input');
          if (oi) oi.value = plannerOrig ? plannerOrig.name : '';
          if (di) di.value = plannerDest ? plannerDest.name : '';
          updatePlannerMarkers();
          if (plannerOrig && plannerDest) runPointToPointSearch();
        });
        document.getElementById('btn-planner-search')?.addEventListener('click', runPointToPointSearch);

        ['orig', 'dest'].forEach((which) => {
          const inp = document.getElementById(which === 'orig' ? 'planner-orig-input' : 'planner-dest-input');
          const box = document.getElementById(which === 'orig' ? 'planner-orig-suggest' : 'planner-dest-suggest');
          inp?.addEventListener('input', (e) => {
            clearTimeout(plannerSuggestTimer);
            const v = e.target.value;
            plannerSuggestTimer = setTimeout(() => searchPlannerPlaces(v, which), 220);
          });
          box?.addEventListener('click', (e) => {
            const btn = e.target.closest('.planner-suggest-item');
            if (!btn) return;
            const idx = Number(btn.getAttribute('data-ps-idx'));
            const item = box._items?.[idx];
            if (item) {
              setPlannerPoint(which, { name: item.name, lat: item.lat, lng: item.lng });
              box.classList.add('hidden');
              if (plannerOrig && plannerDest) runPointToPointSearch();
            }
          });
        });

        document.getElementById('planner-saved-chips')?.addEventListener('click', (e) => {
          const btn = e.target.closest('.planner-saved-chip');
          if (!btn) return;
          const pl = state.savedPlaces[Number(btn.getAttribute('data-pl-saved'))];
          if (!pl) return;
          const target = !plannerOrig ? 'orig' : 'dest';
          setPlannerPoint(target, { name: pl.name, lat: pl.lat, lng: pl.lng });
          if (plannerOrig && plannerDest) runPointToPointSearch();
        });

        document.querySelectorAll('.planner-mode-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            plannerMode = btn.getAttribute('data-plan-mode') || 'all';
            document.querySelectorAll('.planner-mode-btn').forEach(b => {
              const active = b.getAttribute('data-plan-mode') === plannerMode;
              b.className = active
                ? 'planner-mode-btn px-2 py-0.5 rounded-md font-semibold bg-sky-600 text-white'
                : 'planner-mode-btn px-2 py-0.5 rounded-md font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
            });
            renderPlannerResults();
          });
        });

        document.getElementById('planner-sort-select')?.addEventListener('change', renderPlannerResults);
        document.getElementById('planner-max-walk-select')?.addEventListener('change', () => {
          if (plannerOrig && plannerDest) runPointToPointSearch();
        });

        document.getElementById('planner-results-list')?.addEventListener('click', (e) => {
          const jumpBtn = e.target.closest('.planner-jump-btn');
          if (jumpBtn) {
            const [pIdx, lIdx] = jumpBtn.getAttribute('data-plan-jump').split(':').map(Number);
            const leg = plannerResults[pIdx]?.legs?.[lIdx];
            if (!leg) return;
            closePlannerModal();
            if (leg.op === 'MTR') {
              const dir = leg.bound === 'DOWN' ? 'DOWN' : 'UP';
              if (CURRENT_PAGE !== 'mtr') {
                navigateToMtrLine(leg.route, leg.boardStop.stopId, dir);
                return;
              }
              state.mtrDirection = dir;
              switchTab('mtr');
              selectMtrLine(leg.route, leg.boardStop.stopId);
            } else {
              const fStop = {
                stopId: leg.boardStop.stopId,
                nameTc: leg.boardStop.nameTc,
                nameEn: leg.boardStop.nameEn,
                lat: leg.boardStop.lat,
                lng: leg.boardStop.lng,
                triedOtherDir: false,
              };
              if (CURRENT_PAGE !== 'search') {
                navigateToSearchRoute({ op: leg.op, route: leg.route, bound: leg.bound || '', focusStop: fStop });
                return;
              }
              const matches = state.routes.filter(r => r.route === leg.route && (leg.ops.includes(r.op) || r.op === leg.op));
              const target = matches.find(r => r.op === leg.op && r.bound === leg.bound) || matches[0] || null;
              state.pendingFocusStop = fStop;
              switchTab('search');
              if (target) selectRoute(target);
            }
            return;
          }
          const card = e.target.closest('.planner-result-card');
          if (card) {
            const plan = plannerResults[Number(card.getAttribute('data-plan-idx'))];
            if (plan) drawPlannerResultOnMap(plan);
          }
        });

        // Stop Other Routes Modal controls
        document.getElementById('btn-close-stop-routes-modal')?.addEventListener('click', closeStopRoutesModal);
        document.getElementById('stop-routes-modal')?.addEventListener('click', (e) => {
          if (e.target.id === 'stop-routes-modal') closeStopRoutesModal();
        });
        document.getElementById('stop-routes-filter-input')?.addEventListener('input', (e) => {
          renderStopRoutesModalList(e.target.value);
        });
        document.getElementById('stop-routes-modal-list')?.addEventListener('click', (e) => {
          const mtrIcBtn = e.target.closest('.mtr-ic-jump-btn');
          if (mtrIcBtn) {
            const idx = Number(mtrIcBtn.getAttribute('data-mtr-ic-idx'));
            const item = mtrInterchangeModalItems[idx];
            if (item) {
              closeStopRoutesModal();
              selectMtrLine(item.line.code, item.targetStaCode);
            }
            return;
          }
          const btn = e.target.closest('.stop-route-jump-btn');
          if (!btn) return;
          const idx = Number(btn.getAttribute('data-sr-idx'));
          const item = stopRoutesModalItems[idx];
          if (!item) return;
          closeStopRoutesModal();

          const matches = state.routes.filter(r => r.route === item.route && (item.ops.includes(r.op) || r.op === item.op));
          const target = matches.find(r => r.op === item.op && r.bound === item.bound)
            || matches.find(r => r.bound === item.bound)
            || matches[0]
            || null;

          state.pendingFocusStop = {
            stopId: item.stopId,
            nameTc: item.nameTc || stopRoutesModalStop?.nameTc || '',
            nameEn: item.nameEn || stopRoutesModalStop?.nameEn || '',
            lat: item.lat ?? stopRoutesModalStop?.lat ?? null,
            lng: item.lng ?? stopRoutesModalStop?.lng ?? null,
            triedOtherDir: false,
          };

          if (target) {
            selectRoute(target);
          } else {
            state.pendingFocusStop = null;
            const inp = document.getElementById('search-input');
            if (inp) {
              inp.value = item.route;
              state.searchQuery = item.route;
              renderRouteList();
            }
          }
        });

        // Direction switcher
        onEl('detail-directions', 'click', (e) => {
          const btn = e.target.closest('.dir-btn');
          if (!btn) return;
          const idx = Number(btn.getAttribute('data-dir-idx'));
          if (idx === state.activeDirectionIdx) return;
          state.activeDirectionIdx = idx;
          state.expandedStops.clear();
          state.stopEtas.clear();
          loadActiveDirectionStops(++routeLoadSeq);
        });

        // Stop filter input
        onEl('stop-filter-input', 'input', (e) => {
          state.stopFilterQuery = e.target.value;
          renderStopsList();
        });

        // Detail stops list click (stop routes info, toggle star, or expand ETA)
        onEl('detail-stops-list', 'click', (e) => {
          const stopRoutesBtn = e.target.closest('.stop-routes-btn');
          if (stopRoutesBtn) {
            const seq = Number(stopRoutesBtn.getAttribute('data-stop-routes-seq'));
            const stop = state.activeStops.find(s => s.seq === seq);
            if (stop) openStopRoutesModal(stop);
            return;
          }

          const starBtn = e.target.closest('.stop-star-btn');
          if (starBtn) {
            const seq = Number(starBtn.getAttribute('data-star-seq'));
            const stop = state.activeStops.find(s => s.seq === seq);
            const dir = state.selectedDirections[state.activeDirectionIdx];
            if (stop && dir) toggleBookmark(dir, stop);
            return;
          }

          const toggleBtn = e.target.closest('.stop-toggle-btn');
          if (toggleBtn) {
            const seq = Number(toggleBtn.getAttribute('data-stop-seq'));
            const stop = state.activeStops.find(s => s.seq === seq);
            if (!stop) return;
            if (toggleBtn.classList.contains('stop-name-trigger')) {
              const isTriple = registerStopTap(`detail|${stop.stopId}|${stop.seq}`);
              if (isTriple) {
                openStopInGoogleMaps(stop);
                return;
              }
            }
            toggleStopEta(stop);
          }
        });



        // Bookmarks operator filter pills
        onEl('bm-op-filters', 'click', (e) => {
          const btn = e.target.closest('.bm-op-pill');
          if (!btn) return;
          const op = btn.getAttribute('data-bm-op');
          state.bmOpFilter = op;
          document.querySelectorAll('.bm-op-pill').forEach(p => {
            const active = p.getAttribute('data-bm-op') === op;
            p.className = active
              ? 'bm-op-pill px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0 transition flex items-center gap-1'
              : 'bm-op-pill px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0 transition flex items-center gap-1';
          });
          renderBookmarksView();
        });

        // Bookmarks region filter pills
        onEl('bm-region-filters', 'click', (e) => {
          const btn = e.target.closest('.bm-reg-pill');
          if (!btn) return;
          const reg = btn.getAttribute('data-bm-region');
          state.bmRegionFilter = reg;
          document.querySelectorAll('.bm-reg-pill').forEach(p => {
            const active = p.getAttribute('data-bm-region') === reg;
            p.className = active
              ? 'bm-reg-pill px-2 py-1 rounded-lg text-[11px] font-semibold bg-sky-600 text-white shrink-0 transition'
              : 'bm-reg-pill px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 transition';
          });
          renderBookmarksView();
        });

        // Bookmarks group mode cycle button (custom -> region -> op)
        onEl('btn-bm-group-mode', 'click', () => {
          const modes = ['custom', 'region', 'op'];
          const nextIdx = (modes.indexOf(state.bmGroupMode) + 1) % modes.length;
          state.bmGroupMode = modes[nextIdx];
          renderBookmarksView();
        });

        // Bookmarks grid actions (up/down reorder, remove & triple-tap stop name for Google Maps)
        function getOfficialRouteUrl(op, routeCode, routeId) {
          const isEn = state.lang === 'en';
          const code = encodeURIComponent(String(routeCode || '').trim());
          if (op === 'KMB') {
            return `https://search.kmb.hk/KMBWebSite/?action=routesearch&route=${code}&lang=${isEn ? 'en' : 'zh-hk'}`;
          }
          if (op === 'CTB') {
            return `https://mobile.citybus.com.hk/nwp3/?f=1&ds=${code}&dsmode=1&l=${isEn ? '1' : '0'}`;
          }
          if (op === 'GMB') {
            if (routeId) {
              return `https://h2-app-rr.hkemobility.gov.hk/ris_page/get_gmb_detail.php?route_id=${encodeURIComponent(String(routeId))}&lang=${isEn ? 'EN' : 'TC'}`;
            }
            return `https://www.hkemobility.gov.hk/${isEn ? 'en' : 'tc'}/public-transport/gmb`;
          }
          if (op === 'MTR') {
            return `https://www.mtr.com.hk/${isEn ? 'en' : 'ch'}/customer/services/train_service_index.html`;
          }
          return '';
        }

        function openOfficialRoutePage(op, routeCode, routeId) {
          const url = getOfficialRouteUrl(op, routeCode, routeId);
          if (!url) return;
          showToast(state.lang === 'tc' ? '正在開啟官方路線網頁…' : 'Opening official route page…');
          window.open(url, '_blank', 'noopener,noreferrer');
        }

        const routeTitleDoubleTap = { key: '', time: 0 };
        function bindOfficialDoubleTap(el, getTargetFn) {
          if (!el) return;
          el.addEventListener('click', () => {
            const info = getTargetFn();
            if (!info || !info.op) return;
            const key = `${info.op}|${info.route || ''}`;
            const now = Date.now();
            if (routeTitleDoubleTap.key === key && (now - routeTitleDoubleTap.time) <= 420) {
              routeTitleDoubleTap.key = '';
              routeTitleDoubleTap.time = 0;
              openOfficialRoutePage(info.op, info.route, info.routeId);
            } else {
              routeTitleDoubleTap.key = key;
              routeTitleDoubleTap.time = now;
            }
          });
        }

        bindOfficialDoubleTap(document.getElementById('detail-route-num'), () => {
          const r = state.selectedRoute;
          if (!r) return null;
          const activeDir = state.selectedDirections[state.activeDirectionIdx];
          return { op: r.op, route: r.route, routeId: activeDir?.routeId || '' };
        });
        bindOfficialDoubleTap(document.getElementById('mtr-detail-name'), () => (
          state.selectedMtrLine ? { op: 'MTR', route: state.selectedMtrLine } : null
        ));
        bindOfficialDoubleTap(document.getElementById('mtr-detail-code'), () => (
          state.selectedMtrLine ? { op: 'MTR', route: state.selectedMtrLine } : null
        ));

        const bmDoubleTapState = { id: '', time: 0 };
        function jumpToBookmarkRoute(bm) {
          if (!bm) return;
          if (bm.op === 'MTR') {
            if (CURRENT_PAGE !== 'mtr') {
              navigateToMtrLine(bm.lineCode, bm.staCode);
              return;
            }
            switchTab('mtr');
            selectMtrLine(bm.lineCode, bm.staCode);
            return;
          }
          if (CURRENT_PAGE !== 'search') {
            navigateToSearchRoute({
              op: bm.op,
              route: bm.route,
              bound: bm.bound || '',
              serviceType: bm.serviceType || '1',
              region: bm.region || '',
              focusStop: {
                stopId: bm.stopId,
                nameTc: bm.stopNameTc || '',
                nameEn: bm.stopNameEn || '',
                lat: bm.lat ?? null,
                lng: bm.lng ?? null,
                routeId: bm.routeId || '',
                routeSeq: bm.routeSeq || '',
                triedOtherDir: false,
              }
            });
            return;
          }
          let target = null;
          if (bm.op === 'GMB') {
            target = state.routes.find(r => r.op === 'GMB' && r.route === bm.route && (!bm.region || r.region === bm.region))
              || state.routes.find(r => r.op === 'GMB' && r.route === bm.route)
              || null;
          } else {
            const opMatches = state.routes.filter(r => r.op === bm.op && r.route === bm.route);
            target = opMatches.find(r => r.bound === bm.bound && String(r.serviceType || '1') === String(bm.serviceType || '1'))
              || opMatches.find(r => r.bound === bm.bound)
              || opMatches[0]
              || state.routes.find(r => r.route === bm.route)
              || null;
          }
          state.pendingFocusStop = {
            stopId: bm.stopId,
            nameTc: bm.stopNameTc || '',
            nameEn: bm.stopNameEn || '',
            lat: bm.lat ?? null,
            lng: bm.lng ?? null,
            routeId: bm.routeId || '',
            routeSeq: bm.routeSeq || '',
            triedOtherDir: false,
          };
          switchTab('search');
          if (target) {
            selectRoute(target);
          } else {
            state.pendingFocusStop = null;
            const inp = document.getElementById('search-input');
            if (inp) {
              inp.value = bm.route || '';
              state.searchQuery = bm.route || '';
              renderRouteList();
            }
          }
        }

        onEl('bookmarks-grid', 'click', (e) => {
          const upBtn = e.target.closest('.bm-move-up');
          if (upBtn) {
            const id = upBtn.getAttribute('data-move-up');
            if (id) moveBookmark(id, -1);
            return;
          }
          const downBtn = e.target.closest('.bm-move-down');
          if (downBtn) {
            const id = downBtn.getAttribute('data-move-down');
            if (id) moveBookmark(id, 1);
            return;
          }
          const btn = e.target.closest('.bm-remove-btn');
          if (btn) {
            const id = btn.getAttribute('data-remove-bm');
            if (id) removeBookmarkById(id);
            return;
          }
          const bmNameBtn = e.target.closest('.bm-stop-name');
          if (bmNameBtn) {
            const id = bmNameBtn.getAttribute('data-bm-map');
            const bm = state.bookmarks.find(b => b.id === id);
            if (bm && registerStopTap(`bm|${bm.id}`)) {
              openStopInGoogleMaps(bm);
            }
            return;
          }
          const cardEl = e.target.closest('.bm-card');
          if (cardEl) {
            const cardId = cardEl.getAttribute('data-bm-card');
            const now = Date.now();
            if (cardId && bmDoubleTapState.id === cardId && (now - bmDoubleTapState.time) <= 420) {
              bmDoubleTapState.id = '';
              bmDoubleTapState.time = 0;
              const bm = state.bookmarks.find(b => b.id === cardId);
              if (bm) jumpToBookmarkRoute(bm);
            } else {
              bmDoubleTapState.id = cardId || '';
              bmDoubleTapState.time = now;
            }
          }
        });
      }


      // =========================================================================
      // NEARBY TRANSIT (附近交通: GPS + Interactive Map + 100m/500m/1km + Table)
      // =========================================================================
            // =========================================================================
      // STOP OTHER ROUTES MODAL (車站其他路線)
      // =========================================================================
      let stopRoutesModalSeq = 0;
      let stopRoutesModalItems = [];
      let stopRoutesModalStop = null;

      function normalizeStopNameForMatch(name) {
        return String(name || '')
          .toLowerCase()
          .replace(/\([^)]*\)|（[^）]*）/g, '')
          .replace(/[\s,.'"-]/g, '');
      }

      function gatherRoutesForStop(stop) {
        const collected = [];
        const seenStopIds = new Set();

        const addFromStopId = (sid) => {
          const key = String(sid);
          if (seenStopIds.has(key)) return;
          seenStopIds.add(key);
          const arr = state.stopRoutesIndex.get(key);
          if (Array.isArray(arr)) {
            for (const item of arr) collected.push(item);
          }
        };

        // 1. Exact stopId match
        if (stop.stopId) addFromStopId(stop.stopId);

        // 2. Co-located stops (same physical bus bay within 25m, or same normalized stop name within 45m)
        if (Number.isFinite(stop.lat) && Number.isFinite(stop.lng)) {
          const normTarget = normalizeStopNameForMatch(stop.nameTc || stop.nameEn);
          for (const nb of state.nearbyStopsCatalog) {
            if (!nb.stopId || nb.op === 'MTR') continue;
            if (!Number.isFinite(nb.lat) || !Number.isFinite(nb.lng)) continue;
            const dist = haversineMeters(stop.lat, stop.lng, nb.lat, nb.lng);
            if (dist <= 22) {
              addFromStopId(nb.stopId);
            } else if (dist <= 45 && normTarget.length >= 2) {
              const normNb = normalizeStopNameForMatch(nb.nameTc || nb.nameEn);
              if (normNb && (normNb === normTarget || normNb.includes(normTarget) || normTarget.includes(normNb))) {
                addFromStopId(nb.stopId);
              }
            }
          }
        }

        // 3. Fallback for Demo Mode or if fare DB hasn't finished loading yet
        if (collected.length === 0 && state.demoMode) {
          const dir = state.selectedDirections[state.activeDirectionIdx];
          if (dir) {
            collected.push({
              op: dir.op,
              route: dir.route,
              bound: dir.bound || 'O',
              serviceType: dir.serviceType || '1',
              destTc: dir.destTc || '',
              destEn: dir.destEn || '',
              fare: stop.fare || null,
              stopId: stop.stopId,
              stopSeq: stop.seq,
              nameTc: stop.nameTc,
              nameEn: stop.nameEn,
              lat: stop.lat,
              lng: stop.lng,
            });
          }
        }

        // 4. Deduplicate by route + normalized destination (merging joint KMB+CTB into one row)
        const mergedMap = new Map();
        for (const item of collected) {
          const destKey = normalizeStopNameForMatch(item.destTc || item.destEn) || item.bound;
          const mKey = `${item.route}|${destKey}`;
          const existing = mergedMap.get(mKey);
          if (!existing) {
            mergedMap.set(mKey, {
              ...item,
              ops: [item.op],
              isJoint: false,
            });
          } else {
            if (!existing.ops.includes(item.op)) {
              existing.ops.push(item.op);
              if (existing.ops.includes('KMB') && existing.ops.includes('CTB')) {
                existing.isJoint = true;
              }
            }
            if (!existing.fare && item.fare) existing.fare = item.fare;
          }
        }

        const dir = state.selectedDirections[state.activeDirectionIdx];
        const curRoute = dir ? String(dir.route).toUpperCase() : '';
        const curDest = dir ? normalizeStopNameForMatch(dir.destTc || dir.destEn) : '';

        return Array.from(mergedMap.values())
          .map(item => ({
            ...item,
            isCurrent: item.route === curRoute && (!curDest || normalizeStopNameForMatch(item.destTc || item.destEn) === curDest),
          }))
          .sort((a, b) => naturalRouteSort(a, b));
      }

      function renderStopRoutesModalList(filterText = '') {
        const listEl = document.getElementById('stop-routes-modal-list');
        const countEl = document.getElementById('stop-routes-modal-count');
        if (!listEl) return;

        const q = String(filterText || '').trim().toLowerCase();
        const filtered = q
          ? stopRoutesModalItems.filter(it =>
              it.route.toLowerCase().includes(q)
              || (it.destTc || '').toLowerCase().includes(q)
              || (it.destEn || '').toLowerCase().includes(q))
          : stopRoutesModalItems;

        if (countEl) {
          countEl.textContent = state.lang === 'tc' ? `${filtered.length} 條路線` : `${filtered.length} routes`;
        }

        if (filtered.length === 0) {
          listEl.innerHTML = `<div class="px-4 py-8 text-center text-xs text-slate-400">
            ${state.fareDbStatus === 'loading'
              ? (state.lang === 'tc' ? '正在載入全港車站路線資料庫，請稍候再試...' : 'Loading HK stop-route database, please wait...')
              : (state.lang === 'tc' ? '未找到該站的其他路線資料' : 'No other routes found for this stop')}
          </div>`;
          return;
        }

        listEl.innerHTML = filtered.map((item, idx) => {
          const dest = state.lang === 'tc' ? (item.destTc || item.destEn) : (item.destEn || item.destTc);
          const stopName = state.lang === 'tc' ? (item.nameTc || stopRoutesModalStop?.nameTc || '') : (item.nameEn || stopRoutesModalStop?.nameEn || '');
          const fareTxt = formatFareVal(item.fare);
          const badgeHtml = item.isJoint
            ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">${state.lang === 'tc' ? '九巴/城巴' : 'KMB/CTB'}</span>`
            : getOpBadgeHtml(item.op);
          const curTag = item.isCurrent
            ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">${state.lang === 'tc' ? '目前' : 'Current'}</span>`
            : '';
          const etaId = `stop-route-eta-${idx}`;
          const etaHtml = item._etaHtml || `<span class="text-[11px] text-slate-400">...</span>`;

          return `
            <button type="button" data-sr-idx="${stopRoutesModalItems.indexOf(item)}"
              class="stop-route-jump-btn w-full px-3.5 py-2.5 text-left hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition flex items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <div class="w-16 shrink-0 flex flex-col items-start gap-0.5">
                  <span class="text-base font-extrabold font-mono leading-none text-slate-900 dark:text-white">${escHtml(item.route)}</span>
                  ${badgeHtml}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                      ${state.lang === 'tc' ? '往 ' : 'To '}${escHtml(dest || '-')}
                    </span>
                    ${curTag}
                  </div>
                  <div class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    ${escHtml(stopName)}${fareTxt ? ` <span class="font-mono font-semibold text-emerald-700 dark:text-emerald-400">(${fareTxt})</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <div id="${etaId}" class="text-right min-w-[54px]">${etaHtml}</div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0"></i>
              </div>
            </button>
          `;
        }).join('');

        lucide.createIcons();
      }

      async function loadStopRoutesModalEtas(mySeq) {
        if (state.demoMode) return;
        const maxFetch = Math.min(stopRoutesModalItems.length, 14);
        const batchSize = 4;
        for (let i = 0; i < maxFetch; i += batchSize) {
          if (mySeq !== stopRoutesModalSeq) return;
          const batch = stopRoutesModalItems.slice(i, Math.min(i + batchSize, maxFetch));
          await Promise.allSettled(batch.map(async (item) => {
            if (item.op === 'GMB') {
              item._etaHtml = `<span class="text-[11px] font-medium text-sky-600 dark:text-sky-400">${state.lang === 'tc' ? '查看' : 'View'}</span>`;
              return;
            }
            try {
              const rec = await fetchEtaRecord({
                op: item.op,
                route: item.route,
                bound: item.bound,
                serviceType: item.serviceType || '1',
                stopId: item.stopId,
                stopSeq: item.stopSeq,
                seq: item.stopSeq,
                lat: item.lat,
                lng: item.lng,
              });
              const formatted = (rec?.items || []).map(x => formatEtaItem(x)).filter(f => !f.isUnavailable);
              if (formatted.length > 0) {
                const f1 = formatted[0];
                const f2 = formatted[1];
                item._etaHtml = `<div class="text-xs font-extrabold font-mono ${f1.isArriving ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'} leading-tight">${escHtml(f1.primary)}</div>`
                  + (f2 ? `<div class="text-[10px] font-mono text-slate-400 leading-tight mt-0.5">${escHtml(f2.primary)}</div>` : '');
              } else {
                item._etaHtml = `<span class="text-[10px] text-slate-400">${state.lang === 'tc' ? '暫無班次' : 'No ETA'}</span>`;
              }
            } catch (err) {
              item._etaHtml = `<span class="text-[10px] text-slate-400">-</span>`;
            }
          }));
          if (mySeq === stopRoutesModalSeq) {
            const filterVal = document.getElementById('stop-routes-filter-input')?.value || '';
            renderStopRoutesModalList(filterVal);
          }
        }
      }

      function openStopRoutesModal(stop) {
        stopRoutesModalStop = stop;
        if (!state.demoMode && (state.fareDbStatus === 'idle' || state.fareDbStatus === 'failed')) {
          loadFareDatabase(true);
        }
        const mySeq = ++stopRoutesModalSeq;
        stopRoutesModalItems = gatherRoutesForStop(stop);

        const titleEl = document.getElementById('stop-routes-modal-title');
        const subEl = document.getElementById('stop-routes-modal-sub');
        const filterWrap = document.getElementById('stop-routes-filter-wrap');
        const filterInput = document.getElementById('stop-routes-filter-input');

        if (titleEl) titleEl.textContent = state.lang === 'tc' ? (stop.nameTc || stop.nameEn) : (stop.nameEn || stop.nameTc);
        if (subEl) subEl.textContent = state.lang === 'tc' ? (stop.nameEn || '') : (stop.nameTc || '');
        if (filterInput) {
          filterInput.value = '';
          filterInput.placeholder = state.lang === 'tc' ? '篩選路線號碼或目的地...' : 'Filter route or destination...';
        }
        if (filterWrap) {
          filterWrap.classList.toggle('hidden', stopRoutesModalItems.length <= 6);
        }

        document.getElementById('stop-routes-modal')?.classList.remove('hidden');
        renderStopRoutesModalList('');
        loadStopRoutesModalEtas(mySeq);
      }

      function closeStopRoutesModal() {
        stopRoutesModalSeq++;
        document.getElementById('stop-routes-modal')?.classList.add('hidden');
      }

      // =========================================================================
      // ROUTE DETAIL MAP (HONG KONG LANDS DEPARTMENT / 地政總署地圖 + 實際路線)
      // =========================================================================
      let routeMap = null;
      let routeMapBasemapLayer = null;
      let routeMapLabelLayer = null;
      let routeLineLayer = null;
      let routeStopsLayer = null;
      let routeVehiclesLayer = null;
      let routeMapMarkersBySeq = new Map();
      let routeMapLastBounds = null;
      let routeMapRenderSeq = 0;

      function getRouteOperatorColor(op) {
        if (op === 'KMB') return '#dc2626';
        if (op === 'CTB') return '#d97706';
        if (op === 'GMB') return '#059669';
        return '#0284c7';
      }

      function initRouteMap() {
        const container = document.getElementById('route-map');
        if (!container || routeMap || typeof L === 'undefined') return;

        routeMap = L.map('route-map', {
          center: [22.3193, 114.1694],
          zoom: 13,
          minZoom: 10,
          maxZoom: 20,
          zoomControl: true,
          attributionControl: false,
        });

        routeMapBasemapLayer = L.tileLayer(API.LANDSD_BASEMAP, {
          minZoom: 10,
          maxZoom: 20,
          attribution: '&copy; 地政總署 LandsD',
        }).addTo(routeMap);

        routeMapLabelLayer = L.tileLayer(API.LANDSD_LABEL(state.lang), {
          minZoom: 10,
          maxZoom: 20,
          opacity: 1,
        }).addTo(routeMap);

        routeLineLayer = L.layerGroup().addTo(routeMap);
        routeStopsLayer = L.layerGroup().addTo(routeMap);
        routeVehiclesLayer = L.layerGroup().addTo(routeMap);
      }

      function updateRouteMapLanguage() {
        const tc = state.lang === 'tc';
        const fitTxt = document.getElementById('txt-route-map-fit');
        const hideTxt = document.getElementById('txt-route-map-hide');
        const showTxt = document.getElementById('txt-route-map-show');
        if (fitTxt) fitTxt.textContent = tc ? '全線' : 'Fit';
        if (hideTxt) hideTxt.textContent = tc ? '收合' : 'Hide';
        if (showTxt) showTxt.textContent = tc ? '顯示路線地圖（地政總署）' : 'Show Route Map (LandsD)';

        if (routeMap && routeMapLabelLayer) {
          routeMapLabelLayer.setUrl(API.LANDSD_LABEL(state.lang));
        }
        if (routeMap && state.activeStops.length > 0 && !state.routeMapCollapsed) {
          drawRouteStopMarkers();
          drawRouteVehicleMarkers();
        }
        const mtrFit = document.getElementById('txt-mtr-map-fit');
        const mtrHide = document.getElementById('txt-mtr-map-hide');
        const mtrShow = document.getElementById('txt-mtr-map-show');
        if (mtrFit) mtrFit.textContent = tc ? '全線' : 'Fit';
        if (mtrHide) mtrHide.textContent = tc ? '收合' : 'Hide';
        if (mtrShow) mtrShow.textContent = tc ? '顯示港鐵路線地圖（地政總署）' : 'Show MTR Map (LandsD)';
        const pBtn = document.getElementById('txt-btn-planner');
        if (pBtn) pBtn.textContent = tc ? '規劃' : 'Plan';
        if (plannerMap && plannerLabelLayer) {
          plannerLabelLayer.setUrl(API.LANDSD_LABEL(state.lang));
        }
        if (mtrMap && mtrMapLabelLayer) {
          mtrMapLabelLayer.setUrl(API.LANDSD_LABEL(state.lang));
        }
        if (mtrMap && state.selectedMtrLine && !state.mtrMapCollapsed) {
          drawMtrMapStationMarkers();
        }
      }

      function setRouteMapStatus(msg) {
        const el = document.getElementById('route-map-status');
        if (!el) return;
        if (!msg) {
          el.classList.add('hidden');
          el.textContent = '';
        } else {
          el.textContent = msg;
          el.classList.remove('hidden');
        }
      }

      async function fetchRouteWaypointsGeoJson(meta) {
        if (!meta || !meta.gtfsId) return null;
        const gtfsId = String(meta.gtfsId);
        const primary = String(meta.primaryBound || 'O').toUpperCase();
        const candidates = [];
        if (primary === 'O' || primary === 'I') {
          candidates.push(primary);
          candidates.push(primary === 'O' ? 'I' : 'O');
        } else {
          candidates.push('O', 'I');
        }

        for (const b of candidates) {
          const cacheKey = `${gtfsId}-${b}`;
          if (state.routeWaypointsCache.has(cacheKey)) {
            const cached = state.routeWaypointsCache.get(cacheKey);
            if (cached) return cached;
            continue;
          }
          try {
            const geo = await fetchJson(API.ROUTE_WAYPOINTS(gtfsId, b), 7000);
            if (geo && (geo.type === 'FeatureCollection' || geo.type === 'Feature' || geo.type === 'LineString' || geo.type === 'MultiLineString')) {
              state.routeWaypointsCache.set(cacheKey, geo);
              return geo;
            }
            state.routeWaypointsCache.set(cacheKey, null);
          } catch (err) {
            state.routeWaypointsCache.set(cacheKey, null);
          }
        }
        return null;
      }

      function drawRouteStopMarkers() {
        if (!routeMap || !routeStopsLayer) return;
        routeStopsLayer.clearLayers();
        routeMapMarkersBySeq.clear();

        const dir = state.selectedDirections[state.activeDirectionIdx];
        const opColor = getRouteOperatorColor(dir?.op);
        const total = state.activeStops.length;

        state.activeStops.forEach((stop, idx) => {
          if (!Number.isFinite(stop.lat) || !Number.isFinite(stop.lng)) return;
          const isSelected = state.routeMapSelectedSeq === stop.seq;
          const isFirst = idx === 0;
          const isLast = idx === total - 1;

          const fillColor = isSelected ? '#0284c7' : (isFirst ? '#16a34a' : (isLast ? '#dc2626' : '#ffffff'));
          const strokeColor = isSelected ? '#ffffff' : (isFirst || isLast ? '#ffffff' : opColor);
          const radius = isSelected ? 8.5 : (isFirst || isLast ? 6.5 : 4.5);
          const weight = isSelected ? 3 : 2.2;

          const marker = L.circleMarker([stop.lat, stop.lng], {
            radius,
            color: strokeColor,
            weight,
            fillColor,
            fillOpacity: 1,
          }).addTo(routeStopsLayer);

          const sName = state.lang === 'tc' ? stop.nameTc : stop.nameEn;
          marker.bindTooltip(`${stop.seq}. ${sName}`, {
            direction: 'top',
            offset: [0, -6],
            opacity: 0.95,
          });

          marker.on('click', () => {
            toggleStopEta(stop, true);
            scrollToActiveStop(stop.seq);
          });

          if (isSelected) {
            marker.bringToFront();
          }
          routeMapMarkersBySeq.set(stop.seq, marker);
        });
      }

      function drawRouteVehicleMarkers() {
        if (!routeMap || !routeVehiclesLayer || state.routeMapCollapsed) return;
        routeVehiclesLayer.clearLayers();
        if (!state.vehiclePositions || state.vehiclePositions.size === 0 || state.activeStops.length === 0) return;

        const dir = state.selectedDirections[state.activeDirectionIdx];
        const opColor = getRouteOperatorColor(dir?.op);
        const tc = state.lang === 'tc';

        state.activeStops.forEach((stop, idx) => {
          const vInfo = state.vehiclePositions.get(stop.seq);
          if (!vInfo) return;
          if (!Number.isFinite(stop.lat) || !Number.isFinite(stop.lng)) return;

          let lat = stop.lat;
          let lng = stop.lng;
          // If approaching and previous stop has valid coords, place marker slightly ahead of stop along segment
          if (vInfo.status === 'approaching' && idx > 0) {
            const prev = state.activeStops[idx - 1];
            if (prev && Number.isFinite(prev.lat) && Number.isFinite(prev.lng)) {
              lat = prev.lat * 0.35 + stop.lat * 0.65;
              lng = prev.lng * 0.35 + stop.lng * 0.65;
            }
          }

          const isAt = vInfo.status === 'at';
          const pulseCls = isAt ? 'vehicle-arriving' : '';
          const iconHtml = `
            <div class="${pulseCls}" style="width:26px;height:26px;border-radius:9999px;background:${opColor};border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/>
                <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/>
                <circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
              </svg>
            </div>`;

          const busIcon = L.divIcon({
            html: iconHtml,
            className: '',
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });

          const marker = L.marker([lat, lng], {
            icon: busIcon,
            zIndexOffset: 600,
          }).addTo(routeVehiclesLayer);

          const sName = tc ? stop.nameTc : stop.nameEn;
          const minsTxt = Number.isFinite(vInfo.mins) && vInfo.mins > 0
            ? (tc ? `約 ${vInfo.mins} 分鐘` : `~${vInfo.mins} min`)
            : (tc ? '即將到達' : 'Arriving');
          const statusTxt = isAt
            ? (tc ? `已到站／即將到達：#${stop.seq} ${sName}` : `At stop: #${stop.seq} ${sName}`)
            : (tc ? `駛近 #${stop.seq} ${sName}（${minsTxt}）` : `Approaching #${stop.seq} ${sName} (${minsTxt})`);

          marker.bindTooltip(statusTxt, {
            direction: 'top',
            offset: [0, -12],
            opacity: 0.96,
          });

          marker.on('click', () => {
            toggleStopEta(stop, true);
            scrollToActiveStop(stop.seq);
          });
        });
      }

      function fitRouteMapBounds() {
        if (!routeMap || state.routeMapCollapsed) return;
        if (routeMapLastBounds && routeMapLastBounds.isValid()) {
          routeMap.fitBounds(routeMapLastBounds, { padding: [22, 22], maxZoom: 16 });
        }
      }

      function focusRouteMapStop(stop) {
        if (!stop) return;
        state.routeMapSelectedSeq = stop.seq;
        if (!routeMap || state.routeMapCollapsed) return;
        drawRouteStopMarkers();
        const marker = routeMapMarkersBySeq.get(stop.seq);
        if (marker && Number.isFinite(stop.lat) && Number.isFinite(stop.lng)) {
          const targetZoom = Math.max(routeMap.getZoom(), 15);
          routeMap.setView([stop.lat, stop.lng], targetZoom, { animate: true });
          marker.openTooltip();
        }
      }

      async function renderRouteMap(mySeq, shouldFit = true) {
        if (state.routeMapCollapsed) return;
        const myRender = ++routeMapRenderSeq;

        initRouteMap();
        if (!routeMap) return;

        setTimeout(() => {
          if (routeMap && !state.routeMapCollapsed) routeMap.invalidateSize();
        }, 60);

        const dir = state.selectedDirections[state.activeDirectionIdx];
        const opColor = getRouteOperatorColor(dir?.op);

        drawRouteStopMarkers();
        drawRouteVehicleMarkers();

        const stopCoords = state.activeStops
          .filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng))
          .map(s => [s.lat, s.lng]);

        const drawFallbackLine = () => {
          routeLineLayer.clearLayers();
          if (stopCoords.length >= 2) {
            L.polyline(stopCoords, { color: '#ffffff', weight: 6, opacity: 0.75 }).addTo(routeLineLayer);
            const poly = L.polyline(stopCoords, {
              color: opColor,
              weight: 3.5,
              opacity: 0.85,
              dashArray: '6 5',
            }).addTo(routeLineLayer);
            routeMapLastBounds = poly.getBounds();
          } else if (stopCoords.length === 1) {
            routeMapLastBounds = L.latLngBounds(stopCoords);
          }
        };

        // Draw immediate fallback line from stop coordinates while fetching actual road geometry
        drawFallbackLine();
        if (shouldFit && routeMapLastBounds && routeMapLastBounds.isValid()) {
          setTimeout(() => {
            if (myRender === routeMapRenderSeq && routeMap && !state.routeMapCollapsed) {
              routeMap.invalidateSize();
              fitRouteMapBounds();
            }
          }, 80);
        }

        if (state.demoMode || !state.activeRouteMeta?.gtfsId) {
          setRouteMapStatus(stopCoords.length === 0 ? (state.lang === 'tc' ? '正在載入車站位置...' : 'Loading stop coords...') : '');
          return;
        }

        setRouteMapStatus(state.lang === 'tc' ? '載入實際路線中...' : 'Loading route path...');
        const geo = await fetchRouteWaypointsGeoJson(state.activeRouteMeta);
        if (mySeq !== routeLoadSeq || myRender !== routeMapRenderSeq || state.routeMapCollapsed) return;

        if (geo) {
          routeLineLayer.clearLayers();
          L.geoJSON(geo, {
            style: { color: '#ffffff', weight: 7, opacity: 0.88, lineCap: 'round', lineJoin: 'round' }
          }).addTo(routeLineLayer);
          const mainGeoLayer = L.geoJSON(geo, {
            style: { color: opColor, weight: 4, opacity: 0.94, lineCap: 'round', lineJoin: 'round' }
          }).addTo(routeLineLayer);

          const geoBounds = mainGeoLayer.getBounds();
          if (geoBounds && geoBounds.isValid()) {
            routeMapLastBounds = geoBounds;
            if (shouldFit) {
              routeMap.invalidateSize();
              fitRouteMapBounds();
            }
          }
          setRouteMapStatus('');
        } else {
          setRouteMapStatus('');
        }
      }

            // =========================================================================
      // MTR INTERCHANGE LOOKUP & MODAL + MTR LANDSD MAP (NO VEHICLE ICONS)
      // =========================================================================
      const MTR_LINKED_STATIONS = {
        CEN: ['HOK'],
        HOK: ['CEN'],
        TST: ['ETS'],
        ETS: ['TST'],
      };

      function getMtrInterchangeLines(staCode, excludeLineCode) {
        const codesToCheck = [staCode, ...(MTR_LINKED_STATIONS[staCode] || [])];
        const results = [];
        const seenLines = new Set();
        for (const ln of MTR_LINES) {
          if (ln.code === excludeLineCode || seenLines.has(ln.code)) continue;
          const hit = ln.stations.find(([c]) => codesToCheck.includes(c));
          if (hit) {
            seenLines.add(ln.code);
            results.push({ line: ln, targetStaCode: hit[0], targetNameTc: hit[1], targetNameEn: hit[2] });
          }
        }
        return results;
      }

      let mtrInterchangeModalItems = [];

      async function openMtrInterchangeModal(staCode, currentLineCode) {
        const curLine = MTR_LINES.find(l => l.code === currentLineCode);
        const curSta = curLine?.stations.find(([c]) => c === staCode);
        const interchanges = getMtrInterchangeLines(staCode, currentLineCode);
        if (interchanges.length === 0) return;

        const mySeq = ++stopRoutesModalSeq;
        stopRoutesModalItems = [];
        mtrInterchangeModalItems = interchanges.map(ic => ({ ...ic, _etaHtml: '' }));

        const titleEl = document.getElementById('stop-routes-modal-title');
        const subEl = document.getElementById('stop-routes-modal-sub');
        const countEl = document.getElementById('stop-routes-modal-count');
        const filterWrap = document.getElementById('stop-routes-filter-wrap');

        const tc = state.lang === 'tc';
        if (titleEl) titleEl.textContent = curSta ? (tc ? `${curSta[1]}站（轉車站）` : `${curSta[2]} (Interchange)`) : staCode;
        if (subEl) subEl.textContent = curSta ? (tc ? curSta[2] : curSta[1]) : '';
        if (countEl) countEl.textContent = tc ? `${interchanges.length} 條轉乘路線` : `${interchanges.length} lines`;
        if (filterWrap) filterWrap.classList.add('hidden');

        document.getElementById('stop-routes-modal')?.classList.remove('hidden');
        renderMtrInterchangeModalList();

        await Promise.allSettled(mtrInterchangeModalItems.map(async (item) => {
          try {
            if (state.demoMode) {
              item._etaHtml = `<div class="text-[11px] font-mono text-sky-600 dark:text-sky-400">2${t('minUnit')} / 4${t('minUnit')}</div>`;
              return;
            }
            const json = await fetchJson(API.MTR_SCHEDULE(item.line.code, item.targetStaCode), 8000);
            const entry = json?.data?.[`${item.line.code}-${item.targetStaCode}`];
            const up1 = entry?.UP?.[0];
            const dn1 = entry?.DOWN?.[0];
            const fmtT = (tr) => {
              if (!tr) return null;
              const m = parseInt(tr.ttnt, 10);
              if (Number.isNaN(m)) return null;
              return m <= 0 ? (tc ? '即將到達' : 'Arriving') : `${m}${t('minUnit')}`;
            };
            const uTxt = fmtT(up1);
            const dTxt = fmtT(dn1);
            if (uTxt || dTxt) {
              item._etaHtml = `
                ${uTxt ? `<div class="text-[11px] font-mono font-bold text-sky-600 dark:text-sky-400 leading-tight">${escHtml(tc ? item.line.upTc : item.line.upEn)} ${uTxt}</div>` : ''}
                ${dTxt ? `<div class="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 leading-tight mt-0.5">${escHtml(tc ? item.line.downTc : item.line.downEn)} ${dTxt}</div>` : ''}
              `;
            } else {
              item._etaHtml = `<span class="text-[10px] text-slate-400">${tc ? '暫無班次' : 'No train'}</span>`;
            }
          } catch (err) {
            item._etaHtml = `<span class="text-[10px] text-slate-400">-</span>`;
          }
        }));

        if (mySeq === stopRoutesModalSeq) {
          renderMtrInterchangeModalList();
        }
      }

      function renderMtrInterchangeModalList() {
        const listEl = document.getElementById('stop-routes-modal-list');
        if (!listEl) return;
        const tc = state.lang === 'tc';

        listEl.innerHTML = mtrInterchangeModalItems.map((item, idx) => {
          const ln = item.line;
          const lineName = tc ? ln.nameTc : ln.nameEn;
          const termini = tc ? `${ln.stations[0][1]} ↔ ${ln.stations[ln.stations.length - 1][1]}` : `${ln.stations[0][2]} ↔ ${ln.stations[ln.stations.length - 1][2]}`;
          const etaHtml = item._etaHtml || `<span class="text-[11px] text-slate-400">...</span>`;
          return `
            <button type="button" data-mtr-ic-idx="${idx}"
              class="mtr-ic-jump-btn w-full px-3.5 py-3 text-left hover:bg-sky-50/70 dark:hover:bg-slate-800/70 transition flex items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <span class="w-2.5 h-9 rounded-full shrink-0" style="background-color:${ln.color}"></span>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-extrabold text-slate-900 dark:text-white">${escHtml(lineName)}</span>
                    <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white" style="background-color:${ln.color}">${ln.code}</span>
                  </div>
                  <div class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">${escHtml(termini)}</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <div class="text-right">${etaHtml}</div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0"></i>
              </div>
            </button>
          `;
        }).join('');
        lucide.createIcons();
      }

      let mtrMap = null;
      let mtrMapBasemapLayer = null;
      let mtrMapLabelLayer = null;
      let mtrLineLayer = null;
      let mtrStopsLayer = null;
      let mtrMapMarkersByCode = new Map();
      let mtrMapLastBounds = null;
      let mtrMapRenderSeq = 0;

      function initMtrMap() {
        const container = document.getElementById('mtr-map');
        if (!container || mtrMap || typeof L === 'undefined') return;

        mtrMap = L.map('mtr-map', {
          center: [22.3193, 114.1694],
          zoom: 12,
          minZoom: 10,
          maxZoom: 20,
          zoomControl: true,
          attributionControl: false,
        });

        mtrMapBasemapLayer = L.tileLayer(API.LANDSD_BASEMAP, {
          minZoom: 10,
          maxZoom: 20,
        }).addTo(mtrMap);

        mtrMapLabelLayer = L.tileLayer(API.LANDSD_LABEL(state.lang), {
          minZoom: 10,
          maxZoom: 20,
          opacity: 1,
        }).addTo(mtrMap);

        mtrLineLayer = L.layerGroup().addTo(mtrMap);
        mtrStopsLayer = L.layerGroup().addTo(mtrMap);
      }

      function fitMtrMapBounds() {
        if (!mtrMap || state.mtrMapCollapsed) return;
        if (mtrMapLastBounds && mtrMapLastBounds.isValid()) {
          mtrMap.fitBounds(mtrMapLastBounds, { padding: [22, 22], maxZoom: 15 });
        }
      }

      function drawMtrMapStationMarkers() {
        if (!mtrMap || !mtrStopsLayer || state.mtrMapCollapsed) return;
        const ln = MTR_LINES.find(l => l.code === state.selectedMtrLine);
        if (!ln) return;
        mtrStopsLayer.clearLayers();
        mtrMapMarkersByCode.clear();

        ln.stations.forEach(([code, tc, en]) => {
          const coords = MTR_CORE_COORDS[code];
          if (!coords) return;
          const isSelected = state.mtrMapSelectedSta === code;
          const isIc = getMtrInterchangeLines(code, ln.code).length > 0;

          const marker = L.circleMarker(coords, {
            radius: isSelected ? 8.5 : (isIc ? 6.5 : 4.8),
            color: isSelected ? '#ffffff' : ln.color,
            weight: isSelected ? 3 : (isIc ? 3 : 2.2),
            fillColor: isSelected ? ln.color : '#ffffff',
            fillOpacity: 1,
          }).addTo(mtrStopsLayer);

          const sName = state.lang === 'tc' ? tc : en;
          marker.bindTooltip(sName, { direction: 'top', offset: [0, -6], opacity: 0.95 });
          marker.on('click', () => {
            toggleMtrStation(ln.code, code, true);
            setTimeout(() => {
              const btn = document.querySelector(`#mtr-stations-list [data-mtr-sta="${code}"]`);
              if (btn) btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 60);
          });
          if (isSelected) marker.bringToFront();
          mtrMapMarkersByCode.set(code, marker);
        });
      }

      function focusMtrMapStation(staCode) {
        state.mtrMapSelectedSta = staCode;
        if (!mtrMap || state.mtrMapCollapsed) return;
        drawMtrMapStationMarkers();
        const coords = MTR_CORE_COORDS[staCode];
        const marker = mtrMapMarkersByCode.get(staCode);
        if (coords && marker) {
          mtrMap.setView(coords, Math.max(mtrMap.getZoom(), 14), { animate: true });
          marker.openTooltip();
        }
      }

      async function renderMtrRouteMap(shouldFit = true) {
        if (state.mtrMapCollapsed) return;
        const ln = MTR_LINES.find(l => l.code === state.selectedMtrLine);
        if (!ln) return;
        const myRender = ++mtrMapRenderSeq;

        initMtrMap();
        if (!mtrMap) return;

        setTimeout(() => {
          if (mtrMap && !state.mtrMapCollapsed) mtrMap.invalidateSize();
        }, 60);

        drawMtrMapStationMarkers();

        const staCoords = ln.stations.map(([c]) => MTR_CORE_COORDS[c]).filter(Boolean);
        mtrLineLayer.clearLayers();
        if (staCoords.length >= 2) {
          L.polyline(staCoords, { color: '#ffffff', weight: 7, opacity: 0.85 }).addTo(mtrLineLayer);
          const fallbackPoly = L.polyline(staCoords, { color: ln.color, weight: 4.2, opacity: 0.9 }).addTo(mtrLineLayer);
          mtrMapLastBounds = fallbackPoly.getBounds();
        }
        if (shouldFit && mtrMapLastBounds && mtrMapLastBounds.isValid()) {
          setTimeout(() => {
            if (myRender === mtrMapRenderSeq && mtrMap && !state.mtrMapCollapsed) {
              mtrMap.invalidateSize();
              fitMtrMapBounds();
            }
          }, 80);
        }

        if (state.demoMode) return;

        let geo = null;
        if (state.mtrWaypointsCache.has(ln.code)) {
          geo = state.mtrWaypointsCache.get(ln.code);
        } else {
          try {
            const data = await fetchJson(API.MTR_WAYPOINTS(ln.code), 7000);
            if (data && (data.type === 'FeatureCollection' || data.type === 'Feature' || data.type === 'LineString' || data.type === 'MultiLineString')) {
              geo = data;
            }
            state.mtrWaypointsCache.set(ln.code, geo);
          } catch (err) {
            state.mtrWaypointsCache.set(ln.code, null);
          }
        }

        if (myRender !== mtrMapRenderSeq || state.mtrMapCollapsed || state.selectedMtrLine !== ln.code) return;
        if (geo) {
          mtrLineLayer.clearLayers();
          L.geoJSON(geo, { style: { color: '#ffffff', weight: 7.5, opacity: 0.88, lineCap: 'round', lineJoin: 'round' } }).addTo(mtrLineLayer);
          const mainLayer = L.geoJSON(geo, { style: { color: ln.color, weight: 4.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' } }).addTo(mtrLineLayer);
          const gb = mainLayer.getBounds();
          if (gb && gb.isValid()) {
            mtrMapLastBounds = gb;
            if (shouldFit) {
              mtrMap.invalidateSize();
              fitMtrMapBounds();
            }
          }
        }
      }

            // =========================================================================
      // POINT-TO-POINT ROUTE PLANNER (點對點路線規劃 — 參考 hkbus.app/zh/search)
      // =========================================================================
      let plannerMap = null;
      let plannerBasemapLayer = null;
      let plannerLabelLayer = null;
      let plannerOverlayLayer = null;
      let plannerOrigMarker = null;
      let plannerDestMarker = null;
      let plannerOrig = null; // { name, lat, lng }
      let plannerDest = null; // { name, lat, lng }
      let plannerPinMode = null; // 'orig' | 'dest' | null
      let plannerMode = 'all'; // 'all' | 'direct' | 'transfer'
      let plannerResults = [];
      let plannerSearchSeq = 0;
      let plannerSuggestTimer = null;

      // =========================================================================
      // ACTIVE SERVICE / LAST-BUS FILTER (HK TIME UTC+8)
      // =========================================================================
      function getHkNowInfo(nowDate = new Date()) {
        const hkMs = nowDate.getTime() + (nowDate.getTimezoneOffset() + 480) * 60000;
        const hk = new Date(hkMs);
        const y = hk.getFullYear();
        const m = String(hk.getMonth() + 1).padStart(2, '0');
        const d = String(hk.getDate()).padStart(2, '0');
        const ymd = `${y}${m}${d}`;
        const rawDow = hk.getDay(); // 0=Sun..6=Sat
        const dow = state.hkHolidaysSet.has(ymd) ? 0 : rawDow;

        const yest = new Date(hkMs - 86400000);
        const yYmd = `${yest.getFullYear()}${String(yest.getMonth() + 1).padStart(2, '0')}${String(yest.getDate()).padStart(2, '0')}`;
        const yDow = state.hkHolidaysSet.has(yYmd) ? 0 : yest.getDay();

        return {
          nowMin: hk.getHours() * 60 + hk.getMinutes(),
          dow,
          yDow,
        };
      }

      function parseHkHHMM(str) {
        const s = String(str || '').trim();
        if (!/^\d{3,4}$/.test(s)) return null;
        const padded = s.padStart(4, '0');
        const hh = parseInt(padded.slice(0, 2), 10);
        const mm = parseInt(padded.slice(2, 4), 10);
        if (Number.isNaN(hh) || Number.isNaN(mm) || mm >= 60) return null;
        return hh * 60 + mm;
      }

      function isServiceTypeActiveOnDow(typeKey, dow) {
        const map = state.hkServiceDayMap;
        if (!map || !map[typeKey] || !Array.isArray(map[typeKey]) || map[typeKey].length < 7) {
          return true; // Unknown service map -> keep visible
        }
        return String(map[typeKey][dow]) === '1';
      }

      function isRouteCurrentlyInService(freq, jt, nowInfo = getHkNowInfo()) {
        if (state.demoMode) return true;
        if (!freq || typeof freq !== 'object') return true;
        const typeKeys = Object.keys(freq);
        if (typeKeys.length === 0) return true;

        const { nowMin, dow, yDow } = nowInfo;
        const jtNum = Number(jt);
        const tailBuf = Number.isFinite(jtNum) && jtNum > 0 ? Math.min(Math.max(jtNum, 25), 90) : 45;
        const preBuf = 15;
        let hasAnyValidSlot = false;

        for (const tKey of typeKeys) {
          const slots = freq[tKey];
          if (!slots || typeof slots !== 'object') continue;
          const activeToday = isServiceTypeActiveOnDow(tKey, dow);
          const activeYest = isServiceTypeActiveOnDow(tKey, yDow);

          for (const [startStr, val] of Object.entries(slots)) {
            const startM = parseHkHHMM(startStr);
            if (startM === null) continue;
            hasAnyValidSlot = true;

            let endM = startM;
            if (Array.isArray(val) && val[0]) {
              const parsedEnd = parseHkHHMM(val[0]);
              if (parsedEnd !== null) endM = parsedEnd;
            }
            if (endM < startM) endM += 1440; // crosses midnight

            if (activeToday && nowMin >= (startM - preBuf) && nowMin <= (endM + tailBuf)) {
              return true;
            }
            if (activeYest && (nowMin + 1440) >= (startM - preBuf) && (nowMin + 1440) <= (endM + tailBuf)) {
              return true;
            }
          }
        }
        return !hasAnyValidSlot;
      }

      function isMtrCurrentlyInService(nowInfo = getHkNowInfo()) {
        if (state.demoMode) return true;
        // MTR Heavy Rail normally closes between ~01:45 (105m) and ~05:10 (310m)
        return !(nowInfo.nowMin >= 105 && nowInfo.nowMin <= 310);
      }

      function isNearbyRouteActive(r, nowInfo = getHkNowInfo()) {
        if (state.demoMode) return true;
        if (r.op === 'MTR') return isMtrCurrentlyInService(nowInfo);
        if (!Array.isArray(r.freqEntries) || r.freqEntries.length === 0) return true;
        return r.freqEntries.some(fe => isRouteCurrentlyInService(fe.freq, fe.jt, nowInfo));
      }

      function isLastBusPassedRemark(txt) {
        const s = String(txt || '').toLowerCase();
        return s.includes('尾班車已過') || s.includes('最後一班') || s.includes('服務時間已過') || s.includes('last bus') || s.includes('last train');
      }

      function getAllPlannerRoutes() {
        const all = state.plannerRoutes.slice();
        // Append all 10 MTR Heavy Rail lines (UP & DOWN)
        for (const ln of MTR_LINES) {
          const fwdStops = ln.stations.map(([code, tc, en], i) => {
            const c = MTR_CORE_COORDS[code];
            return c ? { stopId: code, stopSeq: i + 1, nameTc: tc + '站', nameEn: en + ' Station', lat: c[0], lng: c[1], fare: null } : null;
          }).filter(Boolean);
          if (fwdStops.length >= 2) {
            all.push({
              op: 'MTR', route: ln.code, mtrColor: ln.color, mtrNameTc: ln.nameTc, mtrNameEn: ln.nameEn,
              bound: 'UP', serviceType: '1', destTc: ln.upTc.replace(/^往\s*/, ''), destEn: ln.upEn.replace(/^To\s*/i, ''),
              stops: fwdStops,
            });
            all.push({
              op: 'MTR', route: ln.code, mtrColor: ln.color, mtrNameTc: ln.nameTc, mtrNameEn: ln.nameEn,
              bound: 'DOWN', serviceType: '1', destTc: ln.downTc.replace(/^往\s*/, ''), destEn: ln.downEn.replace(/^To\s*/i, ''),
              stops: fwdStops.slice().reverse(),
            });
          }
        }
        return all;
      }

      function initPlannerMap() {
        const container = document.getElementById('planner-map');
        if (!container || plannerMap || typeof L === 'undefined') return;
        plannerMap = L.map('planner-map', {
          center: [22.3193, 114.1694],
          zoom: 12,
          minZoom: 10,
          maxZoom: 20,
          zoomControl: true,
          attributionControl: false,
        });
        plannerBasemapLayer = L.tileLayer(API.LANDSD_BASEMAP, { minZoom: 10, maxZoom: 20 }).addTo(plannerMap);
        plannerLabelLayer = L.tileLayer(API.LANDSD_LABEL(state.lang), { minZoom: 10, maxZoom: 20 }).addTo(plannerMap);
        plannerOverlayLayer = L.layerGroup().addTo(plannerMap);

        plannerMap.on('click', (e) => {
          const { lat, lng } = e.latlng;
          const target = plannerPinMode || (!plannerOrig ? 'orig' : 'dest');
          const coordLabel = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          if (target === 'orig') {
            setPlannerPoint('orig', { name: (state.lang === 'tc' ? '地圖起點 ' : 'Map Origin ') + coordLabel, lat, lng });
          } else {
            setPlannerPoint('dest', { name: (state.lang === 'tc' ? '地圖終點 ' : 'Map Dest ') + coordLabel, lat, lng });
          }
          setPlannerPinMode(null);
          if (plannerOrig && plannerDest) runPointToPointSearch();
        });
      }

      function setPlannerPinMode(mode) {
        plannerPinMode = mode;
        const hint = document.getElementById('planner-map-hint');
        const btnO = document.getElementById('btn-planner-orig-pin');
        const btnD = document.getElementById('btn-planner-dest-pin');
        btnO?.classList.toggle('ring-2', mode === 'orig');
        btnO?.classList.toggle('ring-emerald-500', mode === 'orig');
        btnD?.classList.toggle('ring-2', mode === 'dest');
        btnD?.classList.toggle('ring-rose-500', mode === 'dest');
        if (hint) {
          if (mode === 'orig') {
            hint.textContent = state.lang === 'tc' ? '請在地圖點選起點位置' : 'Tap map to set origin';
            hint.classList.remove('hidden');
          } else if (mode === 'dest') {
            hint.textContent = state.lang === 'tc' ? '請在地圖點選終點位置' : 'Tap map to set destination';
            hint.classList.remove('hidden');
          } else {
            hint.classList.add('hidden');
          }
        }
      }

      function makePlannerPinIcon(label, bg) {
        return L.divIcon({
          html: `<div style="width:24px;height:24px;border-radius:9999px;background:${bg};color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;">${label}</div>`,
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
      }

      function setPlannerPoint(which, pt) {
        if (which === 'orig') {
          plannerOrig = pt;
          const inp = document.getElementById('planner-orig-input');
          if (inp && pt) inp.value = pt.name;
        } else {
          plannerDest = pt;
          const inp = document.getElementById('planner-dest-input');
          if (inp && pt) inp.value = pt.name;
        }
        updatePlannerMarkers();
      }

      function updatePlannerMarkers() {
        if (!plannerMap) return;
        if (plannerOrigMarker) { plannerMap.removeLayer(plannerOrigMarker); plannerOrigMarker = null; }
        if (plannerDestMarker) { plannerMap.removeLayer(plannerDestMarker); plannerDestMarker = null; }

        const pts = [];
        if (plannerOrig) {
          plannerOrigMarker = L.marker([plannerOrig.lat, plannerOrig.lng], {
            icon: makePlannerPinIcon(state.lang === 'tc' ? '起' : 'A', '#059669'),
            zIndexOffset: 700,
          }).addTo(plannerMap);
          pts.push([plannerOrig.lat, plannerOrig.lng]);
        }
        if (plannerDest) {
          plannerDestMarker = L.marker([plannerDest.lat, plannerDest.lng], {
            icon: makePlannerPinIcon(state.lang === 'tc' ? '終' : 'B', '#e11d48'),
            zIndexOffset: 700,
          }).addTo(plannerMap);
          pts.push([plannerDest.lat, plannerDest.lng]);
        }
        if (pts.length === 2) {
          plannerMap.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 15 });
        } else if (pts.length === 1) {
          plannerMap.setView(pts[0], 15);
        }
      }

      function renderPlannerSavedChips() {
        const wrap = document.getElementById('planner-saved-chips');
        if (!wrap) return;
        if (!state.savedPlaces || state.savedPlaces.length === 0) {
          wrap.classList.add('hidden');
          wrap.innerHTML = '';
          return;
        }
        wrap.classList.remove('hidden');
        wrap.innerHTML = `<span class="text-[10px] font-semibold text-slate-400 shrink-0">${state.lang === 'tc' ? '常用地點:' : 'Saved:'}</span>`
          + state.savedPlaces.map((pl, i) =>
            `<button type="button" data-pl-saved="${i}" class="planner-saved-chip px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shrink-0 transition">${escHtml(pl.name)}</button>`
          ).join('');
      }

      async function searchPlannerPlaces(q, which) {
        const box = document.getElementById(which === 'orig' ? 'planner-orig-suggest' : 'planner-dest-suggest');
        if (!box) return;
        const trimmed = String(q || '').trim();
        if (trimmed.length < 1) {
          box.classList.add('hidden');
          return;
        }

        const results = [];
        const seen = new Set();
        const pushUnique = (item) => {
          const k = `${item.name.toLowerCase()}|${item.lat.toFixed(3)}|${item.lng.toFixed(3)}`;
          if (seen.has(k)) return;
          seen.add(k);
          results.push(item);
        };

        const ql = trimmed.toLowerCase();
        // 1. Saved places
        for (const sp of (state.savedPlaces || [])) {
          if (sp.name.toLowerCase().includes(ql)) {
            pushUnique({ name: sp.name, sub: state.lang === 'tc' ? '常用地點' : 'Saved Place', lat: sp.lat, lng: sp.lng });
          }
        }
        // 2. MTR stations
        for (const ln of MTR_LINES) {
          for (const [code, tc, en] of ln.stations) {
            if (tc.toLowerCase().includes(ql) || en.toLowerCase().includes(ql) || code.toLowerCase() === ql) {
              const c = MTR_CORE_COORDS[code];
              if (c) pushUnique({ name: state.lang === 'tc' ? `${tc}港鐵站` : `${en} MTR Station`, sub: state.lang === 'tc' ? en : tc, lat: c[0], lng: c[1] });
            }
          }
        }
        // 3. Local bus/GMB stops
        if (typeof searchLocalCatalogPlaces === 'function') {
          for (const h of searchLocalCatalogPlaces(trimmed).slice(0, 4)) pushUnique(h);
        }

        const renderSuggest = () => {
          if (results.length === 0) {
            box.innerHTML = `<div class="px-3 py-2 text-[11px] text-slate-400">${state.lang === 'tc' ? '搜尋中或無符合地點...' : 'Searching...'}</div>`;
          } else {
            box.innerHTML = results.slice(0, 8).map((r, i) => `
              <button type="button" data-ps-which="${which}" data-ps-idx="${i}"
                class="planner-suggest-item w-full px-3 py-2 text-left hover:bg-sky-50 dark:hover:bg-slate-800 transition">
                <div class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">${escHtml(r.name)}</div>
                ${r.sub ? `<div class="text-[10px] text-slate-400 truncate">${escHtml(r.sub)}</div>` : ''}
              </button>
            `).join('');
          }
          box._items = results.slice(0, 8);
          box.classList.remove('hidden');
        };
        renderSuggest();

        // 4. Online HK Gov ALS + Nominatim
        if (trimmed.length >= 2) {
          const [als, nom] = await Promise.all([
            typeof fetchHkGovAlsPlaces === 'function' ? fetchHkGovAlsPlaces(trimmed) : [],
            typeof fetchNominatimHkPlaces === 'function' ? fetchNominatimHkPlaces(trimmed) : [],
          ]);
          for (const a of als) pushUnique(a);
          for (const n of nom) pushUnique(n);
          if (document.getElementById(which === 'orig' ? 'planner-orig-input' : 'planner-dest-input')?.value.trim() === trimmed) {
            renderSuggest();
          }
        }
      }

      function computePointToPointRoutes(orig, dest) {
        const nowInfo = getHkNowInfo();
        const allRoutes = getAllPlannerRoutes().filter(r =>
          r.op === 'MTR' ? isMtrCurrentlyInService(nowInfo) : isRouteCurrentlyInService(r.freq, r.jt, nowInfo)
        );
        const directRaw = [];
        const walkSpeed = 75; // meters per minute

        const maxTotalWalk = Number(document.getElementById('planner-max-walk-select')?.value) || 800;

        const findDirect = (maxWalk) => {
          const hits = [];
          for (const r of allRoutes) {
            let bestBoard = null;
            for (let i = 0; i < r.stops.length - 1; i++) {
              const s = r.stops[i];
              const d = haversineMeters(orig.lat, orig.lng, s.lat, s.lng);
              if (d <= maxWalk && (!bestBoard || d < bestBoard.dist)) {
                bestBoard = { idx: i, stop: s, dist: d };
              }
            }
            if (!bestBoard) continue;

            const remWalk = maxWalk - bestBoard.dist;
            let bestAlight = null;
            for (let j = bestBoard.idx + 1; j < r.stops.length; j++) {
              const s = r.stops[j];
              const d = haversineMeters(dest.lat, dest.lng, s.lat, s.lng);
              if (d <= remWalk && (!bestAlight || d < bestAlight.dist)) {
                bestAlight = { idx: j, stop: s, dist: d };
              }
            }
            if (!bestAlight) continue;

            const stopCount = bestAlight.idx - bestBoard.idx;
            const rideDist = haversineMeters(bestBoard.stop.lat, bestBoard.stop.lng, bestAlight.stop.lat, bestAlight.stop.lng);
            const rideMin = r.op === 'MTR'
              ? Math.max(2, Math.round(stopCount * 2.1 + 1))
              : Math.max(2, Math.round(stopCount * 1.4 + (rideDist / 420)));
            const walkDist = Math.round(bestBoard.dist + bestAlight.dist);
            if (walkDist > maxWalk) continue;
            const walkMin = Math.round(walkDist / walkSpeed);
            const totalMin = walkMin + rideMin + 3; // +3 avg wait

            hits.push({
              type: 'direct',
              legs: [{
                op: r.op,
                ops: [r.op],
                isJoint: false,
                route: r.route,
                bound: r.bound,
                serviceType: r.serviceType,
                mtrColor: r.mtrColor || null,
                mtrNameTc: r.mtrNameTc || null,
                mtrNameEn: r.mtrNameEn || null,
                destTc: r.destTc,
                destEn: r.destEn,
                boardStop: bestBoard.stop,
                alightStop: bestAlight.stop,
                boardDist: Math.round(bestBoard.dist),
                alightDist: Math.round(bestAlight.dist),
                stopCount,
                rideMin,
                fare: bestBoard.stop.fare,
                segCoords: r.stops.slice(bestBoard.idx, bestAlight.idx + 1).map(x => [x.lat, x.lng]),
              }],
              walkDist,
              totalMin,
              totalFare: Number.isFinite(bestBoard.stop.fare) ? bestBoard.stop.fare : null,
            });
          }
          return hits;
        };

        const directHits = findDirect(maxTotalWalk);

        // Deduplicate joint KMB+CTB or same route variants
        const mergedDirect = new Map();
        for (const h of directHits) {
          const leg = h.legs[0];
          const k = `${leg.op === 'MTR' ? 'MTR|' : ''}${leg.route}|${normalizeStopNameForMatch(leg.destTc || leg.destEn)}`;
          const ex = mergedDirect.get(k);
          if (!ex) {
            mergedDirect.set(k, h);
          } else {
            if (!ex.legs[0].ops.includes(leg.op)) {
              ex.legs[0].ops.push(leg.op);
              if (ex.legs[0].ops.includes('KMB') && ex.legs[0].ops.includes('CTB')) ex.legs[0].isJoint = true;
            }
            if (h.totalMin < ex.totalMin) {
              h.legs[0].ops = ex.legs[0].ops;
              h.legs[0].isJoint = ex.legs[0].isJoint;
              mergedDirect.set(k, h);
            }
          }
        }
        const directList = Array.from(mergedDirect.values());

        // 1-Transfer Routes via spatial grid (250m transfer radius)
        const leg1Candidates = [];
        const leg2Grid = new Map(); // "gx,gy" -> [{ routeObj, alightIdx, alightDist, upIdx }]
        const cellDeg = 0.0025; // ~270m
        const cellKey = (lat, lng) => `${Math.floor(lat / cellDeg)},${Math.floor(lng / cellDeg)}`;

        for (const r of allRoutes) {
          let bestB = null;
          for (let i = 0; i < r.stops.length - 1; i++) {
            const d = haversineMeters(orig.lat, orig.lng, r.stops[i].lat, r.stops[i].lng);
            if (d <= maxTotalWalk && (!bestB || d < bestB.dist)) bestB = { idx: i, dist: d };
          }
          if (bestB) leg1Candidates.push({ r, boardIdx: bestB.idx, boardDist: bestB.dist });

          let bestA = null;
          for (let j = 1; j < r.stops.length; j++) {
            const d = haversineMeters(dest.lat, dest.lng, r.stops[j].lat, r.stops[j].lng);
            if (d <= maxTotalWalk && (!bestA || d < bestA.dist)) bestA = { idx: j, dist: d };
          }
          if (bestA) {
            for (let u = 0; u < bestA.idx; u++) {
              const s = r.stops[u];
              const ck = cellKey(s.lat, s.lng);
              if (!leg2Grid.has(ck)) leg2Grid.set(ck, []);
              leg2Grid.get(ck).push({ r, upIdx: u, alightIdx: bestA.idx, alightDist: bestA.dist });
            }
          }
        }

        const transferMap = new Map();
        const directRouteCodes = new Set(directList.map(d => d.legs[0].route));
        const maxLeg1 = leg1Candidates.sort((a, b) => a.boardDist - b.boardDist).slice(0, 45);

        for (const l1 of maxLeg1) {
          const r1 = l1.r;
          for (let t1 = l1.boardIdx + 1; t1 < r1.stops.length; t1++) {
            const s1 = r1.stops[t1];
            const gx = Math.floor(s1.lat / cellDeg);
            const gy = Math.floor(s1.lng / cellDeg);
            for (let dx = -1; dx <= 1; dx++) {
              for (let dy = -1; dy <= 1; dy++) {
                const bucket = leg2Grid.get(`${gx + dx},${gy + dy}`);
                if (!bucket) continue;
                for (const l2 of bucket) {
                  const r2 = l2.r;
                  if (r1.route === r2.route) continue;
                  if (directRouteCodes.has(r1.route) && directRouteCodes.has(r2.route)) continue;
                  const s2 = r2.stops[l2.upIdx];
                  const tDist = haversineMeters(s1.lat, s1.lng, s2.lat, s2.lng);
                  if (tDist > 230) continue;

                  const pairKey = `${r1.op}:${r1.route}->${r2.op}:${r2.route}`;
                  const sc1 = t1 - l1.boardIdx;
                  const sc2 = l2.alightIdx - l2.upIdx;
                  const rm1 = r1.op === 'MTR' ? Math.max(2, Math.round(sc1 * 2.1 + 1)) : Math.max(2, Math.round(sc1 * 1.5 + 2));
                  const rm2 = r2.op === 'MTR' ? Math.max(2, Math.round(sc2 * 2.1 + 1)) : Math.max(2, Math.round(sc2 * 1.5 + 2));
                  const walkDist = Math.round(l1.boardDist + tDist + l2.alightDist);
                  if (walkDist > maxTotalWalk) continue;
                  const totalMin = Math.round(walkDist / walkSpeed) + rm1 + rm2 + 6;
                  const f1 = r1.stops[l1.boardIdx].fare;
                  const f2 = s2.fare;
                  const totalFare = (Number.isFinite(f1) && Number.isFinite(f2)) ? +(f1 + f2).toFixed(1) : null;

                  const ex = transferMap.get(pairKey);
                  if (!ex || totalMin < ex.totalMin) {
                    transferMap.set(pairKey, {
                      type: 'transfer',
                      transferDist: Math.round(tDist),
                      legs: [
                        {
                          op: r1.op, ops: [r1.op], isJoint: false, route: r1.route, bound: r1.bound, serviceType: r1.serviceType,
                          mtrColor: r1.mtrColor || null, mtrNameTc: r1.mtrNameTc || null, mtrNameEn: r1.mtrNameEn || null,
                          destTc: r1.destTc, destEn: r1.destEn,
                          boardStop: r1.stops[l1.boardIdx], alightStop: s1,
                          boardDist: Math.round(l1.boardDist), alightDist: Math.round(tDist),
                          stopCount: sc1, rideMin: rm1, fare: f1,
                          segCoords: r1.stops.slice(l1.boardIdx, t1 + 1).map(x => [x.lat, x.lng]),
                        },
                        {
                          op: r2.op, ops: [r2.op], isJoint: false, route: r2.route, bound: r2.bound, serviceType: r2.serviceType,
                          mtrColor: r2.mtrColor || null, mtrNameTc: r2.mtrNameTc || null, mtrNameEn: r2.mtrNameEn || null,
                          destTc: r2.destTc, destEn: r2.destEn,
                          boardStop: s2, alightStop: r2.stops[l2.alightIdx],
                          boardDist: Math.round(tDist), alightDist: Math.round(l2.alightDist),
                          stopCount: sc2, rideMin: rm2, fare: f2,
                          segCoords: r2.stops.slice(l2.upIdx, l2.alightIdx + 1).map(x => [x.lat, x.lng]),
                        }
                      ],
                      walkDist,
                      totalMin,
                      totalFare,
                    });
                  }
                }
              }
            }
          }
        }

        const transferList = Array.from(transferMap.values())
          .sort((a, b) => a.totalMin - b.totalMin)
          .slice(0, 12);

        return [...directList, ...transferList];
      }

      function drawPlannerResultOnMap(plan) {
        if (!plannerMap || !plannerOverlayLayer || !plan) return;
        plannerOverlayLayer.clearLayers();
        const allPts = [];
        if (plannerOrig) allPts.push([plannerOrig.lat, plannerOrig.lng]);
        if (plannerDest) allPts.push([plannerDest.lat, plannerDest.lng]);

        const firstBoard = plan.legs[0].boardStop;
        const lastAlight = plan.legs[plan.legs.length - 1].alightStop;

        if (plannerOrig) {
          L.polyline([[plannerOrig.lat, plannerOrig.lng], [firstBoard.lat, firstBoard.lng]], {
            color: '#475569', weight: 3, dashArray: '5 5', opacity: 0.85
          }).addTo(plannerOverlayLayer);
        }

        plan.legs.forEach((leg, idx) => {
          const color = leg.op === 'MTR' ? (leg.mtrColor || '#4f46e5') : getRouteOperatorColor(leg.op);
          if (leg.segCoords && leg.segCoords.length >= 2) {
            L.polyline(leg.segCoords, { color: '#ffffff', weight: 7, opacity: 0.85 }).addTo(plannerOverlayLayer);
            L.polyline(leg.segCoords, { color, weight: 4, opacity: 0.95 }).addTo(plannerOverlayLayer);
            leg.segCoords.forEach(p => allPts.push(p));
          }
          L.circleMarker([leg.boardStop.lat, leg.boardStop.lng], {
            radius: 6, color: '#ffffff', weight: 2, fillColor: idx === 0 ? '#059669' : '#d97706', fillOpacity: 1
          }).bindTooltip((state.lang === 'tc' ? '上車: ' : 'Board: ') + (state.lang === 'tc' ? leg.boardStop.nameTc : leg.boardStop.nameEn)).addTo(plannerOverlayLayer);

          L.circleMarker([leg.alightStop.lat, leg.alightStop.lng], {
            radius: 6, color: '#ffffff', weight: 2, fillColor: idx === plan.legs.length - 1 ? '#e11d48' : '#d97706', fillOpacity: 1
          }).bindTooltip((state.lang === 'tc' ? '下車: ' : 'Alight: ') + (state.lang === 'tc' ? leg.alightStop.nameTc : leg.alightStop.nameEn)).addTo(plannerOverlayLayer);

          if (idx === 0 && plan.legs.length === 2) {
            const nextBoard = plan.legs[1].boardStop;
            L.polyline([[leg.alightStop.lat, leg.alightStop.lng], [nextBoard.lat, nextBoard.lng]], {
              color: '#d97706', weight: 3, dashArray: '4 4', opacity: 0.9
            }).addTo(plannerOverlayLayer);
          }
        });

        if (plannerDest) {
          L.polyline([[lastAlight.lat, lastAlight.lng], [plannerDest.lat, plannerDest.lng]], {
            color: '#475569', weight: 3, dashArray: '5 5', opacity: 0.85
          }).addTo(plannerOverlayLayer);
        }

        if (allPts.length >= 2) {
          plannerMap.fitBounds(L.latLngBounds(allPts), { padding: [26, 26], maxZoom: 16 });
        }
      }

      function renderPlannerResults() {
        const listEl = document.getElementById('planner-results-list');
        if (!listEl) return;
        const tc = state.lang === 'tc';
        const sortBy = document.getElementById('planner-sort-select')?.value || 'time';

        let items = plannerResults.filter(p => {
          if (plannerMode === 'direct') return p.type === 'direct';
          if (plannerMode === 'transfer') return p.type === 'transfer';
          return true;
        });

        items.sort((a, b) => {
          if (sortBy === 'fare') {
            const fa = a.totalFare ?? 999;
            const fb = b.totalFare ?? 999;
            if (fa !== fb) return fa - fb;
          } else if (sortBy === 'walk') {
            if (a.walkDist !== b.walkDist) return a.walkDist - b.walkDist;
          }
          if (a.type !== b.type && sortBy === 'time') {
            if (Math.abs(a.totalMin - b.totalMin) <= 6) return a.type === 'direct' ? -1 : 1;
          }
          return a.totalMin - b.totalMin;
        });

        if (items.length === 0) {
          listEl.innerHTML = `<div class="px-4 py-8 text-center text-xs text-slate-400">
            ${tc ? '未找到合適路線，請嘗試調整起點或終點位置' : 'No matching routes found. Try adjusting origin or destination.'}
          </div>`;
          return;
        }

        listEl.innerHTML = items.slice(0, 25).map((plan, rowIdx) => {
          const origIdx = plannerResults.indexOf(plan);
          const legHtml = plan.legs.map((leg, li) => {
            const badge = leg.op === 'MTR'
              ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style="background-color:${leg.mtrColor}">${escHtml(tc ? leg.mtrNameTc : leg.route)}</span>`
              : (leg.isJoint
                  ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">${tc ? '九巴/城巴' : 'KMB/CTB'}</span>`
                  : getOpBadgeHtml(leg.op));
            const rNum = leg.op === 'MTR' ? '' : `<span class="text-sm font-extrabold font-mono text-slate-900 dark:text-white">${escHtml(leg.route)}</span>`;
            const bName = tc ? leg.boardStop.nameTc : leg.boardStop.nameEn;
            const aName = tc ? leg.alightStop.nameTc : leg.alightStop.nameEn;
            const etaBadge = leg._etaTxt ? `<span class="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono text-[10px] font-bold">${escHtml(leg._etaTxt)}</span>` : '';

            return `
              <div class="${li > 0 ? 'mt-1.5 pt-1.5 border-t border-dashed border-slate-200 dark:border-slate-700' : ''}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                    ${badge} ${rNum}
                    <span class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">${tc ? '往 ' : 'To '}${escHtml(tc ? leg.destTc : leg.destEn)}</span>
                    ${etaBadge}
                  </div>
                  <button type="button" data-plan-jump="${origIdx}:${li}"
                    class="planner-jump-btn px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 shrink-0 transition">
                    ${tc ? '即時班次 →' : 'Live ETA →'}
                  </button>
                </div>
                <div class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  ${escHtml(bName)} → ${escHtml(aName)} (${leg.stopCount}${tc ? ' 站' : ' stops'})
                </div>
              </div>
            `;
          }).join('');

          const fareLabel = plan.totalFare !== null ? `$${plan.totalFare.toFixed(1)}` : '';
          const typeTag = plan.type === 'direct'
            ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">${tc ? '直達' : 'Direct'}</span>`
            : `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">${tc ? '轉乘 1 次' : '1 Transfer'}</span>`;

          return `
            <div data-plan-idx="${origIdx}" class="planner-result-card px-3.5 py-2.5 ${rowIdx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent'} hover:bg-sky-50/70 dark:hover:bg-slate-800/80 cursor-pointer transition">
              <div class="flex items-center justify-between gap-2 mb-1">
                <div class="flex items-center gap-1.5">
                  ${typeTag}
                  <span class="text-xs font-extrabold text-slate-900 dark:text-white font-mono">~${plan.totalMin} ${tc ? '分鐘' : 'min'}</span>
                  <span class="text-[11px] text-slate-400">· ${tc ? '步行' : 'Walk'} ${plan.walkDist}m</span>
                </div>
                ${fareLabel ? `<span class="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-400">${fareLabel}</span>` : ''}
              </div>
              ${legHtml}
            </div>
          `;
        }).join('');
      }

      async function runPointToPointSearch() {
        if (!plannerOrig || !plannerDest) {
          showToast(state.lang === 'tc' ? '請先選擇起點及終點' : 'Please select both origin and destination');
          return;
        }
        const mySeq = ++plannerSearchSeq;
        plannerResults = computePointToPointRoutes(plannerOrig, plannerDest);
        renderPlannerResults();
        if (plannerResults.length > 0) drawPlannerResultOnMap(plannerResults[0]);

        if (state.demoMode) return;
        // Fetch live ETA for top 8 first legs
        const top = plannerResults.slice(0, 8);
        await Promise.allSettled(top.map(async (plan) => {
          const leg = plan.legs[0];
          try {
            if (leg.op === 'MTR') {
              const json = await fetchJson(API.MTR_SCHEDULE(leg.route, leg.boardStop.stopId), 7000);
              const entry = json?.data?.[`${leg.route}-${leg.boardStop.stopId}`];
              const tr = (leg.bound === 'DOWN' ? entry?.DOWN : entry?.UP)?.[0];
              if (tr && !Number.isNaN(parseInt(tr.ttnt, 10))) {
                const m = parseInt(tr.ttnt, 10);
                leg._etaTxt = m <= 0 ? (state.lang === 'tc' ? '即將到達' : 'Arriving') : `${m}${t('minUnit')}`;
              }
            } else if (leg.op === 'KMB' || leg.op === 'CTB') {
              const rec = await fetchEtaRecord({
                op: leg.op, route: leg.route, bound: leg.bound, serviceType: leg.serviceType || '1',
                stopId: leg.boardStop.stopId, stopSeq: leg.boardStop.stopSeq, seq: leg.boardStop.stopSeq,
                lat: leg.boardStop.lat, lng: leg.boardStop.lng,
              });
              const allFmt = (rec?.items || []).map(x => formatEtaItem(x));
              const first = allFmt.find(f => !f.isUnavailable);
              if (first) {
                leg._etaTxt = first.primary;
              } else if (allFmt.some(f => isLastBusPassedRemark(f.primary) || isLastBusPassedRemark(f.remark))) {
                plan._ended = true;
              }
            }
          } catch (e) {}
        }));
        if (mySeq === plannerSearchSeq) {
          plannerResults = plannerResults.filter(p => !p._ended);
          renderPlannerResults();
        }
      }

      function openPlannerModal() {
        document.getElementById('planner-modal')?.classList.remove('hidden');
        renderPlannerSavedChips();
        initPlannerMap();
        setTimeout(() => {
          if (plannerMap) plannerMap.invalidateSize();
          updatePlannerMarkers();
        }, 80);
        lucide.createIcons();
      }

      function closePlannerModal() {
        document.getElementById('planner-modal')?.classList.add('hidden');
        setPlannerPinMode(null);
      }

      let nearbyMap = null;
      let nearbyCenterMarker = null;
      let nearbyRadiusCircle = null;
      let nearbyStopsLayer = null;

      const DEMO_NEARBY_STOPS = [
        { id: 'DEMO_NB_MTR_MOK', op: 'MTR', nameTc: '旺角站', nameEn: 'Mong Kok Station', lat: 22.3193, lng: 114.1694, routes: [{ route: 'TWL', op: 'MTR', mtrLine: 'TWL', labelTc: '荃灣綫', labelEn: 'TWL', districts: ['CW','YTM','SSP','KWT','TW'] }, { route: 'KTL', op: 'MTR', mtrLine: 'KTL', labelTc: '觀塘綫', labelEn: 'KTL', districts: ['KC','YTM','SSP','WTS','KT','SK'] }] },
        { id: 'DEMO_NB_KMB_1', op: 'KMB', nameTc: '旺角雅蘭中心', nameEn: 'GRAND PLAZA MONG KOK', lat: 22.3189, lng: 114.1692, routes: [{ route: '1A', op: 'KMB', districts: ['YTM','KC','WTS','KT'] }, { route: '2A', op: 'KMB', districts: ['SSP','YTM','KC','KT'] }, { route: '6', op: 'KMB', districts: ['YTM','SSP'] }, { route: '9', op: 'KMB', districts: ['YTM','KC','WTS','KT'] }] },
        { id: 'DEMO_NB_CTB_1', op: 'CTB', nameTc: '旺角中心 (彌敦道)', nameEn: 'ARGYLE CENTRE (NATHAN ROAD)', lat: 22.3198, lng: 114.1695, routes: [{ route: 'A21', op: 'CTB', districts: ['KC','YTM','SSP','KWT','IS'] }, { route: 'E21', op: 'CTB', districts: ['YTM','SSP','KWT','IS'] }, { route: '104', op: 'CTB', districts: ['CW','WC','KC','YTM','SSP'] }] },
        { id: 'DEMO_NB_GMB_1', op: 'GMB', nameTc: '旺角朗豪坊 (上海街)', nameEn: 'LANGHAM PLACE (SHANGHAI ST)', lat: 22.3182, lng: 114.1684, routes: [{ route: '45M', op: 'GMB', region: 'KLN', districts: ['SSP','YTM'] }, { route: '74', op: 'GMB', region: 'KLN', districts: ['YTM','KC'] }] },
        { id: 'DEMO_NB_KMB_2', op: 'KMB', nameTc: '旺角街市 (亞皆老街)', nameEn: 'MONG KOK MARKET (ARGYLE ST)', lat: 22.3196, lng: 114.1665, routes: [{ route: '2A', op: 'KMB', districts: ['SSP','YTM','KC','KT'] }, { route: '13D', op: 'KMB', districts: ['YTM','KC','KT'] }, { route: '16', op: 'KMB', districts: ['YTM','KC','KT'] }] },
        { id: 'DEMO_NB_MTR_PRE', op: 'MTR', nameTc: '太子站', nameEn: 'Prince Edward Station', lat: 22.3245, lng: 114.1683, routes: [{ route: 'TWL', op: 'MTR', mtrLine: 'TWL', labelTc: '荃灣綫', labelEn: 'TWL', districts: ['CW','YTM','SSP','KWT','TW'] }, { route: 'KTL', op: 'MTR', mtrLine: 'KTL', labelTc: '觀塘綫', labelEn: 'KTL', districts: ['KC','YTM','SSP','WTS','KT','SK'] }] },
        { id: 'DEMO_NB_MTR_YMT', op: 'MTR', nameTc: '油麻地站', nameEn: 'Yau Ma Tei Station', lat: 22.3130, lng: 114.1707, routes: [{ route: 'TWL', op: 'MTR', mtrLine: 'TWL', labelTc: '荃灣綫', labelEn: 'TWL', districts: ['CW','YTM','SSP','KWT','TW'] }, { route: 'KTL', op: 'MTR', mtrLine: 'KTL', labelTc: '觀塘綫', labelEn: 'KTL', districts: ['KC','YTM','SSP','WTS','KT','SK'] }] },
        { id: 'DEMO_NB_CTB_2', op: 'CTB', nameTc: '旺角東站', nameEn: 'MONG KOK EAST STATION', lat: 22.3222, lng: 114.1728, routes: [{ route: 'A21', op: 'CTB', districts: ['KC','YTM','SSP','KWT','IS'] }, { route: '793', op: 'CTB', districts: ['SSP','YTM','KC','KT','SK'] }] },
        { id: 'DEMO_NB_MTR_MKK', op: 'MTR', nameTc: '旺角東站', nameEn: 'Mong Kok East Station', lat: 22.3223, lng: 114.1729, routes: [{ route: 'EAL', op: 'MTR', mtrLine: 'EAL', labelTc: '東鐵綫', labelEn: 'EAL', districts: ['WC','YTM','KC','ST','TP','NO'] }] },
      ];

      // Core MTR station coordinates fallback (used when offline or before hkbus JSON loads)
      const MTR_CORE_COORDS = {
        CEN: [22.2819, 114.1583], ADM: [22.2790, 114.1655], TST: [22.2976, 114.1722],
        JOR: [22.3049, 114.1717], YMT: [22.3130, 114.1707], MOK: [22.3193, 114.1694],
        PRE: [22.3245, 114.1683], SSP: [22.3307, 114.1622], CSW: [22.3354, 114.1563],
        LCK: [22.3372, 114.1483], MEF: [22.3381, 114.1376], LAK: [22.3484, 114.1261],
        KWF: [22.3571, 114.1279], KWH: [22.3632, 114.1312], TWH: [22.3707, 114.1251],
        TSW: [22.3736, 114.1178],
        WHA: [22.3051, 114.1895], HOM: [22.3092, 114.1828], SKM: [22.3320, 114.1688],
        KOT: [22.3369, 114.1761], LOF: [22.3381, 114.1872], WTS: [22.3417, 114.1939],
        DIH: [22.3400, 114.2017], CHH: [22.3348, 114.2089], KOB: [22.3235, 114.2141],
        NTK: [22.3155, 114.2190], KWT: [22.3122, 114.2263], LAT: [22.3067, 114.2330],
        YAT: [22.2978, 114.2372], TIK: [22.3042, 114.2525],
        KET: [22.2812, 114.1286], HKU: [22.2840, 114.1355], SYP: [22.2858, 114.1428],
        SHW: [22.2867, 114.1516], WAC: [22.2775, 114.1731], CAB: [22.2802, 114.1846],
        TIH: [22.2827, 114.1917], FOH: [22.2882, 114.1937], NOP: [22.2911, 114.2007],
        QUB: [22.2879, 114.2097], TAK: [22.2847, 114.2165], SWH: [22.2814, 114.2220],
        SKW: [22.2791, 114.2289], HFC: [22.2768, 114.2397], CHW: [22.2643, 114.2366],
        TKO: [22.3075, 114.2600], LHP: [22.2957, 114.2688], HAH: [22.3156, 114.2644],
        POA: [22.3226, 114.2581],
        HOK: [22.2849, 114.1582], KOW: [22.3049, 114.1615], OLY: [22.3178, 114.1602],
        NAC: [22.3267, 114.1534], TSY: [22.3585, 114.1070], SUN: [22.3316, 114.0289],
        TUC: [22.2892, 113.9416],
        OCP: [22.2486, 114.1742], WCH: [22.2481, 114.1681], LET: [22.2422, 114.1561],
        SOH: [22.2425, 114.1492],
        EXC: [22.2820, 114.1753], HUH: [22.3029, 114.1816], MKK: [22.3223, 114.1729],
        TAW: [22.3730, 114.1786], SHT: [22.3821, 114.1879], FOT: [22.3953, 114.1983],
        RAC: [22.4000, 114.2028], UNI: [22.4133, 114.2102], TAP: [22.4446, 114.1704],
        TWO: [22.4508, 114.1611], FAN: [22.4922, 114.1387], SHS: [22.5011, 114.1277],
        LOW: [22.5282, 114.1133], LMC: [22.5144, 114.0657],
        WKS: [22.4289, 114.2439], MOS: [22.4247, 114.2315], HEO: [22.4176, 114.2259],
        TSH: [22.4088, 114.2231], SHM: [22.3879, 114.2084], CIO: [22.3828, 114.2036],
        STW: [22.3772, 114.1949], CKT: [22.3749, 114.1862], HIK: [22.3645, 114.1708],
        KAT: [22.3304, 114.1994], SUW: [22.3259, 114.1912], TKW: [22.3173, 114.1875],
        ETS: [22.2956, 114.1753], AUS: [22.3046, 114.1664], TWW: [22.3686, 114.1095],
        KSR: [22.4347, 114.0634], YUL: [22.4462, 114.0353], LOP: [22.4478, 114.0252],
        TIS: [22.4481, 114.0049], SIH: [22.4119, 113.9788], TUM: [22.3953, 113.9731],
        AIR: [22.3160, 113.9369], AWE: [22.3219, 113.9410], DIS: [22.3156, 114.0450]
      };

      const HK_DISTRICTS_18 = [
        { code: 'CW',  nameTc: '中西區',   nameEn: 'Central & Western', region: 'HKI' },
        { code: 'WC',  nameTc: '灣仔區',   nameEn: 'Wan Chai',          region: 'HKI' },
        { code: 'EA',  nameTc: '東區',     nameEn: 'Eastern',           region: 'HKI' },
        { code: 'SO',  nameTc: '南區',     nameEn: 'Southern',          region: 'HKI' },
        { code: 'YTM', nameTc: '油尖旺區', nameEn: 'Yau Tsim Mong',     region: 'KLN' },
        { code: 'SSP', nameTc: '深水埗區', nameEn: 'Sham Shui Po',      region: 'KLN' },
        { code: 'KC',  nameTc: '九龍城區', nameEn: 'Kowloon City',      region: 'KLN' },
        { code: 'WTS', nameTc: '黃大仙區', nameEn: 'Wong Tai Sin',      region: 'KLN' },
        { code: 'KT',  nameTc: '觀塘區',   nameEn: 'Kwun Tong',         region: 'KLN' },
        { code: 'KWT', nameTc: '葵青區',   nameEn: 'Kwai Tsing',        region: 'NT'  },
        { code: 'TW',  nameTc: '荃灣區',   nameEn: 'Tsuen Wan',         region: 'NT'  },
        { code: 'TM',  nameTc: '屯門區',   nameEn: 'Tuen Mun',          region: 'NT'  },
        { code: 'YL',  nameTc: '元朗區',   nameEn: 'Yuen Long',         region: 'NT'  },
        { code: 'NO',  nameTc: '北區',     nameEn: 'North',             region: 'NT'  },
        { code: 'TP',  nameTc: '大埔區',   nameEn: 'Tai Po',            region: 'NT'  },
        { code: 'ST',  nameTc: '沙田區',   nameEn: 'Sha Tin',           region: 'NT'  },
        { code: 'SK',  nameTc: '西貢區',   nameEn: 'Sai Kung',          region: 'NT'  },
        { code: 'IS',  nameTc: '離島區',   nameEn: 'Islands',           region: 'NT'  },
      ];

      const MTR_LINE_DISTRICTS_18 = {
        TWL: ['CW', 'YTM', 'SSP', 'KWT', 'TW'],
        KTL: ['KC', 'YTM', 'SSP', 'WTS', 'KT', 'SK'],
        ISL: ['CW', 'WC', 'EA'],
        TKL: ['EA', 'KT', 'SK'],
        TCL: ['CW', 'YTM', 'SSP', 'KWT', 'IS'],
        SIL: ['CW', 'SO'],
        EAL: ['WC', 'YTM', 'KC', 'ST', 'TP', 'NO'],
        TML: ['TM', 'YL', 'TW', 'SSP', 'YTM', 'KC', 'WTS', 'ST'],
        AEL: ['CW', 'YTM', 'KWT', 'IS'],
        DRL: ['TW', 'IS'],
      };

      // Accurate GPS-coordinate boundary polygons for all 18 Hong Kong districts.
      // Using physical coordinates FIRST prevents false positives from cross-district road names
      // (e.g., 沙田坳道 in Wong Tai Sin, 大埔道 in Sham Shui Po, 太子道東 in Kowloon City/WTS, 長沙街 in Mong Kok).
      const HK_DISTRICT_POLYGONS_18 = [
        // Hong Kong Island (4)
        ['CW', [[22.290,114.115],[22.292,114.166],[22.278,114.167],[22.266,114.160],[22.266,114.122],[22.280,114.112]]],
        ['WC', [[22.292,114.166],[22.290,114.194],[22.263,114.196],[22.260,114.172],[22.266,114.160],[22.278,114.167]]],
        ['EA', [[22.295,114.194],[22.296,114.230],[22.276,114.262],[22.252,114.258],[22.255,114.212],[22.263,114.196]]],
        ['SO', [[22.266,114.120],[22.266,114.160],[22.260,114.172],[22.263,114.196],[22.255,114.212],[22.252,114.258],[22.195,114.265],[22.195,114.120]]],
        // Kowloon (5)
        ['YTM', [[22.326,114.152],[22.326,114.1732],[22.307,114.176],[22.292,114.179],[22.292,114.154],[22.308,114.150]]],
        ['SSP', [[22.348,114.128],[22.348,114.169],[22.326,114.170],[22.326,114.152],[22.316,114.132],[22.333,114.120]]],
        ['KC',  [[22.345,114.169],[22.345,114.187],[22.333,114.192],[22.328,114.205],[22.312,114.215],[22.298,114.195],[22.298,114.176],[22.326,114.1732],[22.326,114.170]]],
        ['WTS', [[22.356,114.184],[22.356,114.220],[22.333,114.218],[22.332,114.192],[22.345,114.187]]],
        ['KT',  [[22.333,114.205],[22.335,114.244],[22.315,114.248],[22.284,114.250],[22.284,114.220],[22.312,114.200]]],
        // New Territories (9)
        ['KWT', [[22.371,114.122],[22.371,114.148],[22.348,114.148],[22.348,114.128],[22.330,114.115],[22.330,114.082],[22.362,114.082],[22.366,114.112]]],
        ['TW',  [[22.415,114.045],[22.415,114.148],[22.371,114.148],[22.371,114.122],[22.366,114.112],[22.362,114.082],[22.345,114.055],[22.360,114.035]]],
        ['TM',  [[22.425,113.890],[22.425,114.035],[22.355,114.035],[22.355,113.890]]],
        ['YL',  [[22.525,113.950],[22.525,114.100],[22.415,114.100],[22.415,114.035],[22.425,114.035],[22.425,113.950]]],
        ['NO',  [[22.565,114.080],[22.565,114.320],[22.478,114.320],[22.478,114.100],[22.525,114.100]]],
        ['TP',  [[22.478,114.100],[22.478,114.320],[22.436,114.320],[22.436,114.215],[22.415,114.148],[22.415,114.100]]],
        ['ST',  [[22.425,114.148],[22.436,114.215],[22.436,114.252],[22.410,114.260],[22.356,114.225],[22.356,114.184],[22.348,114.148]]],
        ['SK',  [[22.420,114.252],[22.420,114.420],[22.260,114.420],[22.260,114.250],[22.315,114.248],[22.335,114.244],[22.356,114.225]]],
        ['IS',  [[22.345,113.820],[22.345,114.060],[22.200,114.120],[22.150,114.120],[22.150,113.820]]],
      ];

      // Representative geographic anchors (fallback only for coastal/bridge points outside polygons)
      const HK_DISTRICT_ANCHORS = [
        ['CW', 22.282, 114.155], ['CW', 22.284, 114.132],
        ['WC', 22.278, 114.178], ['WC', 22.272, 114.186],
        ['EA', 22.288, 114.205], ['EA', 22.275, 114.236],
        ['SO', 22.248, 114.158], ['SO', 22.225, 114.210], ['SO', 22.263, 114.133],
        ['YTM', 22.313, 114.169], ['YTM', 22.299, 114.171], ['YTM', 22.321, 114.161],
        ['SSP', 22.333, 114.157], ['SSP', 22.337, 114.142],
        ['KC', 22.323, 114.186], ['KC', 22.306, 114.186], ['KC', 22.336, 114.177],
        ['WTS', 22.342, 114.198], ['WTS', 22.348, 114.202],
        ['KT', 22.315, 114.225], ['KT', 22.303, 114.236], ['KT', 22.326, 114.216],
        ['KWT', 22.357, 114.126], ['KWT', 22.353, 114.104],
        ['TW', 22.371, 114.114], ['TW', 22.368, 114.060],
        ['TM', 22.393, 113.973], ['TM', 22.374, 113.993],
        ['YL', 22.445, 114.032], ['YL', 22.460, 114.001], ['YL', 22.435, 114.068],
        ['NO', 22.498, 114.135], ['NO', 22.525, 114.175],
        ['TP', 22.450, 114.168], ['TP', 22.465, 114.220],
        ['ST', 22.382, 114.188], ['ST', 22.424, 114.232], ['ST', 22.373, 114.179],
        ['SK', 22.315, 114.263], ['SK', 22.382, 114.273],
        ['IS', 22.290, 113.941], ['IS', 22.310, 113.922], ['IS', 22.265, 113.995],
      ];

      function pointInPolygon18(lat, lng, poly) {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const xi = poly[i][0], yi = poly[i][1];
          const xj = poly[j][0], yj = poly[j][1];
          const intersect = ((yi > lng) !== (yj > lng)) &&
            (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
          if (intersect) inside = !inside;
        }
        return inside;
      }

      // Strictly coordinate-first 18-district lookup (only falls back to nearest anchor if on bridge/reclamation edge)
      function inferHkDistrict18(nameTc, nameEn, lat, lng) {
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat > 22.1 && lat < 22.6 && lng > 113.8 && lng < 114.5) {
          for (const [code, poly] of HK_DISTRICT_POLYGONS_18) {
            if (pointInPolygon18(lat, lng, poly)) return code;
          }
          let bestCode = null;
          let bestSq = Infinity;
          for (const [code, aLat, aLng] of HK_DISTRICT_ANCHORS) {
            const dLat = lat - aLat;
            const dLng = lng - aLng;
            const sq = dLat * dLat + dLng * dLng;
            if (sq < bestSq) {
              bestSq = sq;
              bestCode = code;
            }
          }
          return bestCode;
        }
        return null;
      }

      function haversineMeters(lat1, lng1, lat2, lng2) {
        const R = 6371000;
        const toRad = d => d * Math.PI / 180;
        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
          Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      }

      function buildMtrFallbackEntries() {
        const mtrList = [];
        const mtrSeen = new Map();
        for (const ln of MTR_LINES) {
          for (const [staCode, nameTc, nameEn] of ln.stations) {
            const coords = MTR_CORE_COORDS[staCode];
            if (!coords) continue;
            let rec = mtrSeen.get(staCode);
            if (!rec) {
              rec = {
                id: `MTR|${staCode}`,
                stopId: staCode,
                op: 'MTR',
                nameTc: `${nameTc}站`,
                nameEn: `${nameEn} Station`,
                lat: coords[0],
                lng: coords[1],
                routes: []
              };
              mtrSeen.set(staCode, rec);
              mtrList.push(rec);
            }
            if (!rec.routes.some(r => r.route === ln.code)) {
              rec.routes.push({ route: ln.code, op: 'MTR', mtrLine: ln.code, labelTc: ln.nameTc, labelEn: ln.nameEn, districts: MTR_LINE_DISTRICTS_18[ln.code] || [] });
            }
          }
        }
        return mtrList;
      }

      function buildNearbyCatalogFromHkbus(data) {
        const stopList = data?.stopList;
        const routeList = data?.routeList;
        if (!stopList || !routeList) return;
        state.stopRoutesIndex = new Map();
        state.plannerRoutes = [];
        state.hkServiceDayMap = data.serviceDayMap || {};
        state.hkHolidaysSet = new Set(Array.isArray(data.holidays) ? data.holidays : []);
        for (const [sid, sInfo] of Object.entries(stopList)) {
          const lat = Number(sInfo?.location?.lat);
          const lng = Number(sInfo?.location?.lng ?? sInfo?.location?.long);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            state.hkbusStopCoordsMap.set(String(sid), { lat, lng });
          }
        }

        // Map stopKey ("OP|stopId") -> { id, op, nameTc, nameEn, lat, lng, routesMap }
        const catalogMap = new Map();
        const opMap = { kmb: 'KMB', lwb: 'KMB', ctb: 'CTB', nwfb: 'CTB', gmb: 'GMB', mtr: 'MTR' };

        // Pre-cache stopId -> 18-district code for O(1) lookup across routes
        const stopDistrictCache = new Map();
        const getStopDist = (sid, sInfo) => {
          if (stopDistrictCache.has(sid)) return stopDistrictCache.get(sid);
          const lat = Number(sInfo?.location?.lat);
          const lng = Number(sInfo?.location?.lng ?? sInfo?.location?.long);
          const d = inferHkDistrict18(sInfo?.name?.zh, sInfo?.name?.en, lat, lng);
          stopDistrictCache.set(sid, d);
          return d;
        };

        for (const entry of Object.values(routeList)) {
          if (!entry || !entry.route || !entry.stops) continue;
          const rCode = String(entry.route).toUpperCase();

          for (const [rawCo, stopIds] of Object.entries(entry.stops)) {
            const op = opMap[String(rawCo).toLowerCase()];
            if (!op || !Array.isArray(stopIds)) continue;

            // Populate stopRoutesIndex & plannerRoutes for instant point-to-point routing
            if (op === 'KMB' || op === 'CTB' || op === 'GMB') {
              const rawCoLowerP = String(rawCo).toLowerCase();
              const boundValP = entry.bound?.[rawCoLowerP] || entry.bound?.[op.toLowerCase()] || 'O';
              const faresArrP = Array.isArray(entry.fares) ? entry.fares : [];
              const pStops = [];
              for (let pi = 0; pi < stopIds.length; pi++) {
                const sidP = String(stopIds[pi]);
                const sInfoP = stopList[sidP];
                const slatP = Number(sInfoP?.location?.lat);
                const slngP = Number(sInfoP?.location?.lng ?? sInfoP?.location?.long);
                if (Number.isFinite(slatP) && Number.isFinite(slngP)) {
                  pStops.push({
                    stopId: sidP,
                    stopSeq: pi + 1,
                    nameTc: sInfoP?.name?.zh || sInfoP?.name?.en || sidP,
                    nameEn: sInfoP?.name?.en || sInfoP?.name?.zh || sidP,
                    lat: slatP,
                    lng: slngP,
                    fare: (pi < faresArrP.length && faresArrP[pi] !== null && faresArrP[pi] !== undefined && faresArrP[pi] !== '') ? parseFloat(String(faresArrP[pi])) : null,
                  });
                }
              }
              if (pStops.length >= 2) {
                state.plannerRoutes.push({
                  op,
                  route: rCode,
                  bound: String(boundValP).toUpperCase().charAt(0) === 'I' ? 'I' : 'O',
                  serviceType: entry.serviceType ? String(entry.serviceType) : '1',
                  destTc: entry.dest?.zh || '',
                  destEn: entry.dest?.en || '',
                  origTc: entry.orig?.zh || '',
                  origEn: entry.orig?.en || '',
                  freq: entry.freq || null,
                  jt: entry.jt ?? null,
                  stops: pStops,
                });
              }
              const rawCoLower = String(rawCo).toLowerCase();
              const boundVal = entry.bound?.[rawCoLower] || entry.bound?.[op.toLowerCase()] || 'O';
              const faresArr = Array.isArray(entry.fares) ? entry.fares : [];
              for (let i = 0; i < stopIds.length; i++) {
                const sid = String(stopIds[i]);
                const sInfo = stopList[sid];
                const slat = Number(sInfo?.location?.lat);
                const slng = Number(sInfo?.location?.lng ?? sInfo?.location?.long);
                const rawFare = (i < faresArr.length && faresArr[i] !== null && faresArr[i] !== undefined && faresArr[i] !== '') ? String(faresArr[i]) : null;
                if (!state.stopRoutesIndex.has(sid)) state.stopRoutesIndex.set(sid, []);
                state.stopRoutesIndex.get(sid).push({
                  op,
                  route: rCode,
                  bound: String(boundVal).toUpperCase().charAt(0) === 'I' ? 'I' : 'O',
                  serviceType: entry.serviceType ? String(entry.serviceType) : '1',
                  destTc: entry.dest?.zh || '',
                  destEn: entry.dest?.en || '',
                  origTc: entry.orig?.zh || '',
                  origEn: entry.orig?.en || '',
                  fare: rawFare,
                  stopId: sid,
                  stopSeq: i + 1,
                  nameTc: sInfo?.name?.zh || sInfo?.name?.en || sid,
                  nameEn: sInfo?.name?.en || sInfo?.name?.zh || sid,
                  lat: Number.isFinite(slat) ? slat : null,
                  lng: Number.isFinite(slng) ? slng : null,
                });
              }
            }

            // Precompute onward-only 18 districts per stop index (suffix from i to terminal)
            // so districts ALREADY passed BEFORE the current stop are excluded.
            const isMtrKnown = op === 'MTR' && MTR_LINE_DISTRICTS_18[rCode];
            const onwardDistsByIdx = new Array(stopIds.length);
            if (!isMtrKnown) {
              const suffixSet = new Set();
              for (let i = stopIds.length - 1; i >= 0; i--) {
                const sInfo = stopList[stopIds[i]];
                if (sInfo) {
                  const d = getStopDist(stopIds[i], sInfo);
                  if (d) suffixSet.add(d);
                }
                onwardDistsByIdx[i] = Array.from(suffixSet);
              }
            }

            for (let i = 0; i < stopIds.length; i++) {
              const sid = stopIds[i];
              const sInfo = stopList[sid];
              if (!sInfo || !sInfo.location) continue;
              const lat = Number(sInfo.location.lat);
              const lng = Number(sInfo.location.lng ?? sInfo.location.long);
              if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) continue;

              const key = `${op}|${sid}`;
              let rec = catalogMap.get(key);
              if (!rec) {
                rec = {
                  id: key,
                  stopId: sid,
                  op,
                  nameTc: sInfo.name?.zh || sInfo.name?.en || sid,
                  nameEn: sInfo.name?.en || sInfo.name?.zh || sid,
                  lat,
                  lng,
                  routesMap: new Map()
                };
                catalogMap.set(key, rec);
              }
              let rObj = rec.routesMap.get(rCode);
              if (!rObj) {
                const mtrLine = op === 'MTR' ? MTR_LINES.find(l => l.code === rCode) : null;
                const bVal = entry.bound?.[rawCo];
                const boundHint = (bVal === 'O' || bVal === 'I') ? bVal : null;
                rObj = {
                  route: rCode,
                  op,
                  boundHint,
                  mtrLine: mtrLine ? mtrLine.code : null,
                  labelTc: mtrLine ? mtrLine.nameTc : rCode,
                  labelEn: mtrLine ? mtrLine.nameEn : rCode,
                  districtSet: new Set(),
                  freqEntries: []
                };
                rec.routesMap.set(rCode, rObj);
              }
              rObj.freqEntries.push({ freq: entry.freq || null, jt: entry.jt ?? null });
              const onward = isMtrKnown ? MTR_LINE_DISTRICTS_18[rCode] : (onwardDistsByIdx[i] || []);
              for (const d of onward) rObj.districtSet.add(d);
            }
          }
        }

        const list = [];
        let hasMtr = false;
        for (const rec of catalogMap.values()) {
          if (rec.op === 'MTR') hasMtr = true;
          const routes = Array.from(rec.routesMap.values()).map(r => ({
            route: r.route,
            op: r.op,
            boundHint: r.boundHint,
            mtrLine: r.mtrLine,
            labelTc: r.labelTc,
            labelEn: r.labelEn,
            districts: Array.from(r.districtSet),
            freqEntries: r.freqEntries || []
          })).sort(naturalRouteSort);
          list.push({
            id: rec.id,
            stopId: rec.stopId,
            op: rec.op,
            nameTc: rec.nameTc,
            nameEn: rec.nameEn,
            lat: rec.lat,
            lng: rec.lng,
            routes
          });
        }

        if (!hasMtr) {
          list.push(...buildMtrFallbackEntries());
        }

        if (list.length > 0) {
          state.nearbyStopsCatalog = list;
        }
      }

      function buildNearbyFallbackCatalog() {
        if (state.demoMode) {
          state.nearbyStopsCatalog = DEMO_NEARBY_STOPS.slice();
          return;
        }
        const list = [];
        // Add MTR stations with known core coordinates
        const mtrSeen = new Map();
        for (const ln of MTR_LINES) {
          for (const [staCode, nameTc, nameEn] of ln.stations) {
            const coords = MTR_CORE_COORDS[staCode];
            if (!coords) continue;
            let rec = mtrSeen.get(staCode);
            if (!rec) {
              rec = {
                id: `MTR|${staCode}`,
                stopId: staCode,
                op: 'MTR',
                nameTc: `${nameTc}站`,
                nameEn: `${nameEn} Station`,
                lat: coords[0],
                lng: coords[1],
                routes: []
              };
              mtrSeen.set(staCode, rec);
              list.push(rec);
            }
            if (!rec.routes.some(r => r.route === ln.code)) {
              rec.routes.push({ route: ln.code, op: 'MTR', mtrLine: ln.code, labelTc: ln.nameTc, labelEn: ln.nameEn, districts: MTR_LINE_DISTRICTS_18[ln.code] || [] });
            }
          }
        }
        // Add KMB stops from kmbStopsMap if already fetched
        for (const [sid, s] of state.kmbStopsMap.entries()) {
          if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
            list.push({
              id: `KMB|${sid}`,
              stopId: sid,
              op: 'KMB',
              nameTc: s.nameTc || s.nameEn || sid,
              nameEn: s.nameEn || s.nameTc || sid,
              lat: s.lat,
              lng: s.lng,
              routes: []
            });
          }
        }
        if (list.length > 0) {
          state.nearbyStopsCatalog = list;
        }
      }

      let nearbyMarkerMap = new Map();

      function updateMapPanStateUi() {
        if (!nearbyMap) return;
        const c = nearbyMap.getCenter();
        const drift = haversineMeters(c.lat, c.lng, state.nearbyCenter.lat, state.nearbyCenter.lng);
        const moved = drift > 15;
        const crosshair = document.getElementById('nearby-map-crosshair');
        const updBtn = document.getElementById('btn-nearby-update-center');
        if (crosshair) crosshair.classList.toggle('hidden', !moved);
        if (updBtn) {
          updBtn.className = moved
            ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-sky-500 bg-sky-50 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 text-xs font-bold shadow-sm transition shrink-0'
            : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-900/30 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-sm transition shrink-0';
        }
      }

      function renderNearbySelectedStopCard() {
        const card = document.getElementById('nearby-selected-stop-card');
        if (!card) return;
        const item = state.nearbySelectedStopId
          ? state.nearbyLastResults.find(x => x.id === state.nearbySelectedStopId)
          : null;
        if (!item) {
          card.classList.add('hidden');
          card.innerHTML = '';
          return;
        }
        const stopName = state.lang === 'tc' ? item.nameTc : item.nameEn;
        const routeChips = item.routes && item.routes.length > 0
          ? item.routes.map(r => {
              const lbl = r.op === 'MTR'
                ? (state.lang === 'tc' ? (r.labelTc || r.route) : (r.labelEn || r.route))
                : r.route;
              const mtrObj = r.op === 'MTR' ? MTR_LINES.find(l => l.code === (r.mtrLine || r.route)) : null;
              const styleAttr = mtrObj ? `style="background-color:${mtrObj.color};color:#fff;border-color:transparent;"` : '';
              const chipCls = mtrObj
                ? 'nearby-route-chip inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold hover:opacity-90 transition cursor-pointer'
                : 'nearby-route-chip inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-sky-100 dark:hover:bg-sky-900/50 hover:text-sky-700 dark:hover:text-sky-300 border border-sky-200 dark:border-slate-700 shadow-xs transition cursor-pointer';
              return `<button type="button" class="${chipCls}" ${styleAttr} data-nb-stop-id="${escHtml(item.id)}" data-nb-op="${escHtml(r.op)}" data-nb-route="${escHtml(r.route)}" data-nb-mtr="${escHtml(r.mtrLine || '')}" data-nb-bound="${escHtml(r.boundHint || '')}">${escHtml(lbl)}</button>`;
            }).join(' ')
          : '<span class="text-xs text-slate-400">—</span>';

        card.classList.remove('hidden');
        card.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              ${(Array.isArray(item.ops) && item.ops.length > 1 ? item.ops.map(op => nearbyOpBadgeHtml(op)).join('') : nearbyOpBadgeHtml(item.op))}
              <button type="button" class="nearby-stop-name font-bold text-xs text-slate-900 dark:text-white hover:text-sky-600 dark:hover:text-sky-400 truncate text-left" data-nb-stop-id="${escHtml(item.id)}">
                ${escHtml(stopName)}
              </button>
              <span class="text-[11px] font-mono font-semibold text-sky-600 dark:text-sky-400 shrink-0">${formatDistanceMeters(item.dist)}</span>
            </div>
            <button id="btn-close-selected-stop" type="button" class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800 transition shrink-0" aria-label="Close">
              ✕
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5">${routeChips}</div>
        `;
      }

      let nearbySelectedHalo = null;
      function clearNearbySelectedHalo() {
        if (nearbySelectedHalo && nearbyMap) {
          try { nearbyMap.removeLayer(nearbySelectedHalo); } catch (_) {}
        }
        nearbySelectedHalo = null;
      }

      function selectNearbyStop(stopItem, options = {}) {
        if (!stopItem) return;
        state.nearbySelectedStopId = stopItem.id;
        clearNearbySelectedHalo();
        if (nearbyMap && Number.isFinite(stopItem.lat) && Number.isFinite(stopItem.lng)) {
          nearbySelectedHalo = L.circleMarker([stopItem.lat, stopItem.lng], {
            radius: 19,
            color: '#0284c7',
            weight: 2.5,
            opacity: 0.85,
            fillColor: '#38bdf8',
            fillOpacity: 0.25,
            interactive: false
          }).addTo(nearbyMap);
          if (options.panToStop) {
            const targetZoom = Math.max(nearbyMap.getZoom() || 17, 17);
            nearbyMap.setView([stopItem.lat, stopItem.lng], targetZoom, { animate: true });
            const mapEl = document.getElementById('nearby-map');
            if (mapEl) {
              const rect = mapEl.getBoundingClientRect();
              if (rect.top < 12 || rect.bottom > window.innerHeight - 12) {
                mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }
          }
        }
        // Highlight selected marker radius/border
        for (const [sid, m] of nearbyMarkerMap.entries()) {
          const isSel = sid === stopItem.id;
          const isMtr = sid.startsWith('MTR|');
          m.setStyle({
            radius: isSel ? 11.5 : (isMtr ? 8 : 7),
            color: isSel ? '#0284c7' : '#ffffff',
            weight: isSel ? 3.5 : 1.5
          });
          if (isSel) {
            m.bringToFront();
            m.openPopup();
          }
        }
        renderNearbySelectedStopCard();
        // Highlight matching row in table if visible
        document.querySelectorAll('#nearby-results-container tr[data-nb-row-id]').forEach(tr => {
          const active = tr.getAttribute('data-nb-row-id') === stopItem.id;
          tr.classList.toggle('bg-sky-50/90', active);
          tr.classList.toggle('dark:bg-sky-900/30', active);
        });
      }

      function initNearbyMapIfNeeded() {
        const container = document.getElementById('nearby-map');
        if (!container || nearbyMap || typeof L === 'undefined') return;

        nearbyMap = L.map('nearby-map', {
          center: [state.nearbyCenter.lat, state.nearbyCenter.lng],
          zoom: 16,
          zoomControl: true,
          attributionControl: false
        });

        L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19
        }).addTo(nearbyMap);

        nearbyStopsLayer = L.layerGroup().addTo(nearbyMap);

        nearbyRadiusCircle = L.circle([state.nearbyCenter.lat, state.nearbyCenter.lng], {
          radius: state.nearbyRadius,
          color: '#0284c7',
          weight: 2,
          fillColor: '#38bdf8',
          fillOpacity: 0.14
        }).addTo(nearbyMap);

        nearbyCenterMarker = L.marker([state.nearbyCenter.lat, state.nearbyCenter.lng], {
          draggable: true
        }).addTo(nearbyMap);

        nearbyCenterMarker.on('dragend', () => {
          const pos = nearbyCenterMarker.getLatLng();
          setNearbyCenter(pos.lat, pos.lng, false);
        });

        nearbyMap.on('moveend', updateMapPanStateUi);

        // Generous 30px touch radius around stop markers: tapping near a stop shows its popup & routes below instead of moving the search center
        nearbyMap.on('click', (e) => {
          if (state.nearbyLastResults.length > 0) {
            const clickPt = nearbyMap.latLngToContainerPoint(e.latlng);
            let bestStop = null;
            let bestPx = 30;
            for (const s of state.nearbyLastResults) {
              const sPt = nearbyMap.latLngToContainerPoint([s.lat, s.lng]);
              const dPx = clickPt.distanceTo(sPt);
              if (dPx <= bestPx) {
                bestPx = dPx;
                bestStop = s;
              }
            }
            if (bestStop) {
              selectNearbyStop(bestStop);
              return;
            }
          }
          setNearbyCenter(e.latlng.lat, e.latlng.lng, false);
        });
      }

      function setNearbyCenter(lat, lng, panMap = true) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        state.nearbyCenter = { lat, lng };
        state.nearbySelectedStopId = null;
        safeSetStorage(STORAGE_KEYS.LAST_NEARBY_CENTER, { lat, lng });
        const badge = document.getElementById('nearby-coords-badge');
        if (badge) badge.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        const preview = document.getElementById('nearby-save-coords-preview');
        if (preview) preview.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

        if (nearbyMap && nearbyCenterMarker && nearbyRadiusCircle) {
          nearbyCenterMarker.setLatLng([lat, lng]);
          nearbyRadiusCircle.setLatLng([lat, lng]);
          nearbyRadiusCircle.setRadius(state.nearbyRadius);
          if (panMap) {
            const zoom = state.nearbyRadius <= 100 ? 18 : (state.nearbyRadius <= 300 ? 17 : 15);
            nearbyMap.setView([lat, lng], zoom, { animate: true });
          }
          updateMapPanStateUi();
        }
        renderNearbyView();
      }

      function triggerNearbyGps() {
        const btn = document.getElementById('btn-nearby-gps');
        if (!navigator.geolocation) {
          showToast(t('nearbyGpsUnsupported'));
          return;
        }
        if (btn) btn.disabled = true;
        showToast(t('nearbyGpsLocating'));

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (btn) btn.disabled = false;
            setNearbyCenter(pos.coords.latitude, pos.coords.longitude, true);
            showToast(t('nearbyGpsSuccess'));
          },
          () => {
            if (btn) btn.disabled = false;
            showToast(t('nearbyGpsDenied'));
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
      }

      function nearbyOpColor(op) {
        if (op === 'KMB') return '#dc2626';
        if (op === 'CTB') return '#ca8a04';
        if (op === 'GMB') return '#059669';
        if (op === 'MTR') return '#7c3aed';
        return '#0284c7';
      }

      function nearbyOpBadgeHtml(op) {
        if (op === 'KMB') return `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">${escHtml(t('opKmbShort'))}</span>`;
        if (op === 'CTB') return `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">${escHtml(t('opCtb'))}</span>`;
        if (op === 'GMB') return `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">${escHtml(t('opGmbShort'))}</span>`;
        if (op === 'MTR') return `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">${escHtml(t('opMtrShort'))}</span>`;
        return escHtml(op);
      }

      function formatDistanceMeters(m) {
        if (m < 1000) return `${Math.round(m)}m`;
        return `${(m / 1000).toFixed(2)}km`;
      }

      function normalizeStopName(str) {
        return String(str || '')
          .toLowerCase()
          .replace(/[\s()（）\-\/,，.。]/g, '')
          .replace(/(車站|巴士總站|總站|站|station|bus terminus|terminus)$/i, '');
      }

      function findMatchingActiveStop(target) {
        if (!target || !state.activeStops || state.activeStops.length === 0) return null;
        // 1. Exact stopId match
        if (target.stopId) {
          const byId = state.activeStops.find(s => String(s.stopId) === String(target.stopId));
          if (byId) return byId;
        }
        // 2. Closest coordinate match within 150m
        if (Number.isFinite(target.lat) && Number.isFinite(target.lng)) {
          let best = null;
          let bestDist = 150;
          for (const s of state.activeStops) {
            if (Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
              const d = haversineMeters(target.lat, target.lng, s.lat, s.lng);
              if (d < bestDist) {
                bestDist = d;
                best = s;
              }
            }
          }
          if (best) return best;
        }
        // 3. Normalized stop name match
        const tTc = normalizeStopName(target.nameTc);
        const tEn = normalizeStopName(target.nameEn);
        if (tTc || tEn) {
          const byName = state.activeStops.find(s => {
            const sTc = normalizeStopName(s.nameTc);
            const sEn = normalizeStopName(s.nameEn);
            return (tTc && sTc && (sTc === tTc || sTc.includes(tTc) || tTc.includes(sTc))) ||
                   (tEn && sEn && (sEn === tEn || sEn.includes(tEn) || tEn.includes(sEn)));
          });
          if (byName) return byName;
        }
        return null;
      }

      function resolveAndConsumeFocusStop(mySeq) {
        const pending = state.pendingFocusStop;
        if (!pending) return null;
        const matched = findMatchingActiveStop(pending);
        if (matched) {
          state.pendingFocusStop = null;
          return matched;
        }
        // If not found in this direction, automatically try the next direction once
        if (!pending.triedOtherDir && state.selectedDirections.length > 1) {
          pending.triedOtherDir = true;
          state.activeDirectionIdx = (state.activeDirectionIdx + 1) % state.selectedDirections.length;
          loadActiveDirectionStops(mySeq);
          return 'SWITCHED_DIR';
        }
        state.pendingFocusStop = null;
        return null;
      }

      function scrollToActiveStop(seq) {
        setTimeout(() => {
          const btn = document.querySelector(`#detail-stops-list [data-stop-seq="${seq}"]`);
          if (btn) {
            btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const row = btn.closest('div.border-b') || btn.parentElement;
            if (row) {
              row.classList.add('ring-2', 'ring-sky-400', 'bg-sky-50/70', 'dark:bg-sky-900/30');
              setTimeout(() => row.classList.remove('ring-2', 'ring-sky-400'), 2200);
            }
          }
        }, 160);
      }

      function jumpFromNearbyRoute(op, routeCode, mtrLineCode, stopItem, boundHint) {
        if (op === 'MTR') {
          const lnCode = mtrLineCode || routeCode;
          const ln = MTR_LINES.find(l => l.code === lnCode);
          if (ln) {
            let focusSta = null;
            if (stopItem) {
              const sid = String(stopItem.stopId || '').toUpperCase();
              const byCode = ln.stations.find(([c]) => c === sid);
              if (byCode) {
                focusSta = byCode[0];
              } else {
                const nTc = normalizeStopName(stopItem.nameTc);
                const nEn = normalizeStopName(stopItem.nameEn);
                const byName = ln.stations.find(([, tc, en]) =>
                  (nTc && normalizeStopName(tc) === nTc) || (nEn && normalizeStopName(en) === nEn)
                );
                if (byName) focusSta = byName[0];
              }
            }
            if (CURRENT_PAGE !== 'mtr') {
              navigateToMtrLine(lnCode, focusSta);
              return;
            }
            switchTab('mtr');
            selectMtrLine(lnCode, focusSta);
            return;
          }
        }
        if (CURRENT_PAGE !== 'search') {
          navigateToSearchRoute({
            op,
            route: routeCode,
            bound: boundHint || '',
            focusStop: stopItem ? {
              stopId: stopItem.stopId,
              nameTc: stopItem.nameTc,
              nameEn: stopItem.nameEn,
              lat: stopItem.lat,
              lng: stopItem.lng,
              triedOtherDir: false,
            } : null,
          });
          return;
        }
        // Find matching bus/minibus route in state.routes (preferring boundHint if available)
        const rUpper = String(routeCode).toUpperCase();
        const matches = state.routes.filter(r => r.op === op && String(r.route).toUpperCase() === rUpper);
        const target = (boundHint && matches.find(r => r.bound === boundHint)) || matches[0] || null;

        state.pendingFocusStop = stopItem ? {
          stopId: stopItem.stopId,
          nameTc: stopItem.nameTc,
          nameEn: stopItem.nameEn,
          lat: stopItem.lat,
          lng: stopItem.lng,
          triedOtherDir: false
        } : null;

        switchTab('search');
        if (target) {
          selectRoute(target);
        } else {
          state.pendingFocusStop = null;
          const inp = document.getElementById('search-input');
          if (inp) {
            inp.value = routeCode;
            state.searchQuery = routeCode;
            renderRouteList();
          }
        }
      }

      function renderNearbyTableHtml(rows) {
        return `
          <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table class="w-full table-fixed text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-800/70 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th class="py-1.5 px-1 sm:px-2 font-semibold whitespace-nowrap w-[44px] sm:w-14">${escHtml(t('nearbyColDist'))}</th>
                  <th class="py-1.5 px-1 sm:px-2 font-semibold whitespace-nowrap w-[38px] sm:w-14">${escHtml(t('nearbyColType'))}</th>
                  <th class="py-1.5 px-1.5 sm:px-2.5 font-semibold w-[82px] sm:w-[140px]">${escHtml(t('nearbyColStop'))}</th>
                  <th class="py-1.5 px-1.5 sm:px-2.5 font-semibold">${escHtml(t('nearbyColRoutes'))}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${rows.map((item, rowIdx) => {
                  const stopName = state.lang === 'tc' ? item.nameTc : item.nameEn;
                  const opsList = Array.isArray(item.ops) && item.ops.length > 0 ? item.ops : [item.op];
                  const isMixedOps = opsList.length > 1;
                  const typeBadgesHtml = isMixedOps
                    ? `<div class="flex flex-col gap-0.5 items-start">${opsList.map(op => nearbyOpBadgeHtml(op)).join('')}</div>`
                    : nearbyOpBadgeHtml(item.op);
                  const routeChips = item.routes && item.routes.length > 0
                    ? item.routes.map(r => {
                        const lbl = r.op === 'MTR'
                          ? (state.lang === 'tc' ? (r.labelTc || r.route) : (r.labelEn || r.route))
                          : r.route;
                        const mtrObj = r.op === 'MTR' ? MTR_LINES.find(l => l.code === (r.mtrLine || r.route)) : null;
                        const styleAttr = mtrObj ? `style="background-color:${mtrObj.color};color:#fff;border-color:transparent;"` : '';
                        const opAccent = isMixedOps && !mtrObj
                          ? (r.op === 'KMB' ? 'border-l-2 border-l-red-500' : (r.op === 'CTB' ? 'border-l-2 border-l-amber-400' : (r.op === 'GMB' ? 'border-l-2 border-l-emerald-500' : '')))
                          : '';
                        const chipCls = mtrObj
                          ? 'nearby-route-chip inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold hover:opacity-90 transition cursor-pointer'
                          : `nearby-route-chip inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-sky-100 dark:hover:bg-sky-900/50 hover:text-sky-700 dark:hover:text-sky-300 border border-slate-200 dark:border-slate-700 ${opAccent} transition cursor-pointer`;
                        return `<button type="button" class="${chipCls}" ${styleAttr} data-nb-stop-id="${escHtml(item.id)}" data-nb-op="${escHtml(r.op)}" data-nb-route="${escHtml(r.route)}" data-nb-mtr="${escHtml(r.mtrLine || '')}" data-nb-bound="${escHtml(r.boundHint || '')}">${escHtml(lbl)}</button>`;
                      }).join(' ')
                    : '<span class="text-[11px] text-slate-400">—</span>';

                  return `
                    <tr data-nb-row-id="${escHtml(item.id)}" class="hover:bg-sky-50/70 dark:hover:bg-slate-800/80 transition ${state.nearbySelectedStopId === item.id ? 'bg-sky-100/80 dark:bg-sky-900/40' : (rowIdx % 2 === 1 ? 'bg-slate-100/80 dark:bg-slate-800/55' : 'bg-transparent')}">
                      <td class="py-1.5 px-1 sm:px-2 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap align-top">
                        <button type="button" class="nearby-stop-dist hover:underline cursor-pointer text-left" data-nb-stop-id="${escHtml(item.id)}" title="${escHtml(state.lang === 'tc' ? '在地圖顯示位置' : 'Show on map')}">${formatDistanceMeters(item.dist)}</button>
                      </td>
                      <td class="py-1.5 px-1 sm:px-2 whitespace-nowrap align-top">${typeBadgesHtml}</td>
                      <td class="py-1.5 px-1.5 sm:px-2.5 align-top break-words leading-snug">
                        <button type="button" class="nearby-stop-name text-left text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 transition break-words" data-nb-stop-id="${escHtml(item.id)}">
                          ${escHtml(stopName)}
                        </button>
                      </td>
                      <td class="py-1.5 px-1.5 sm:px-2.5 align-top">
                        <div class="flex flex-wrap gap-1">${routeChips}</div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }

      function renderNearbyDistrictPills(opFilteredStops) {
        const pillsEl = document.getElementById('nearby-district-pills');
        const shortcutBtn = document.getElementById('btn-nearby-district-mode-shortcut');
        if (shortcutBtn) {
          const span = shortcutBtn.querySelector('span');
          if (span) {
            span.textContent = state.nearbyViewMode === 'district' ? t('nearbyDistrict18FlatBtn') : t('nearbyDistrict18GroupBtn');
          }
        }
        if (!pillsEl) return;

        // Count how many stops in opFilteredStops have at least 1 route passing through each of the 18 districts
        const dCounts = {};
        for (const d of HK_DISTRICTS_18) dCounts[d.code] = 0;
        for (const s of opFilteredStops) {
          const seen = new Set();
          for (const r of (s.routes || [])) {
            for (const dc of (r.districts || [])) {
              if (!seen.has(dc) && dCounts[dc] !== undefined) {
                seen.add(dc);
                dCounts[dc]++;
              }
            }
          }
        }

        const activeCls = 'nearby-dist-pill px-2 py-1 rounded-lg text-[11px] font-semibold bg-sky-600 text-white shrink-0 transition';
        const availCls = 'nearby-dist-pill px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-900/30 shrink-0 transition';
        const zeroCls = 'nearby-dist-pill px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 shrink-0 transition';

        const allBtn = `<button type="button" data-nearby-dist="ALL" class="${state.nearbyDistrictFilter === 'ALL' ? activeCls : availCls}">${escHtml(t('nearbyDistrict18All'))}</button>`;
        const distBtns = HK_DISTRICTS_18.map(d => {
          const cnt = dCounts[d.code] || 0;
          const lbl = state.lang === 'tc' ? d.nameTc : d.nameEn;
          const cls = state.nearbyDistrictFilter === d.code ? activeCls : (cnt > 0 ? availCls : zeroCls);
          return `<button type="button" data-nearby-dist="${d.code}" class="${cls}">${escHtml(lbl)} <span class="opacity-75">${cnt}</span></button>`;
        }).join('');

        pillsEl.innerHTML = allBtn + distBtns;
      }

      function renderNearbyView() {
        const container = document.getElementById('nearby-results-container');
        const summaryEl = document.getElementById('nearby-summary-text');
        const groupLbl = document.getElementById('nearby-group-mode-label');
        if (!container) return;

        if (groupLbl) {
          groupLbl.textContent = state.nearbyViewMode === 'district'
            ? t('nearbyModeDistrict')
            : (state.nearbyViewMode === 'type' ? t('nearbyModeGrouped') : t('nearbyModeDistance'));
        }

        // Update coordinates badge & radius circle
        const badge = document.getElementById('nearby-coords-badge');
        if (badge) badge.textContent = `${state.nearbyCenter.lat.toFixed(4)}, ${state.nearbyCenter.lng.toFixed(4)}`;
        if (nearbyRadiusCircle) {
          nearbyRadiusCircle.setLatLng([state.nearbyCenter.lat, state.nearbyCenter.lng]);
          nearbyRadiusCircle.setRadius(state.nearbyRadius);
        }

        // Compute all stops within radius using bounding-box prefilter + exact Haversine
        const { lat, lng } = state.nearbyCenter;
        const rMeters = state.nearbyRadius;
        const latDelta = (rMeters / 111320) * 1.15;
        const lngDelta = (rMeters / (111320 * Math.cos(lat * Math.PI / 180))) * 1.15;

        const nowInfo = getHkNowInfo();
        const allWithin = [];
        for (const s of state.nearbyStopsCatalog) {
          if (Math.abs(s.lat - lat) > latDelta || Math.abs(s.lng - lng) > lngDelta) continue;
          const dist = haversineMeters(lat, lng, s.lat, s.lng);
          if (dist <= rMeters) {
            const activeRoutes = (s.routes || []).filter(r => isNearbyRouteActive(r, nowInfo));
            if (activeRoutes.length === 0) continue;
            allWithin.push({ ...s, routes: activeRoutes, dist });
          }
        }
        allWithin.sort((a, b) => a.dist - b.dist);

        // Update per-type counts
        const counts = { ALL: allWithin.length, KMB: 0, CTB: 0, GMB: 0, MTR: 0 };
        for (const s of allWithin) {
          if (counts[s.op] !== undefined) counts[s.op]++;
        }
        document.querySelectorAll('#nearby-op-pills .nearby-cnt').forEach(el => {
          const k = el.getAttribute('data-cnt');
          if (k && counts[k] !== undefined) el.textContent = counts[k];
        });

        // Apply transport type filter
        const opFiltered = state.nearbyOpFilter === 'ALL'
          ? allWithin
          : allWithin.filter(s => s.op === state.nearbyOpFilter);

        // Render 18-district pills with live counts
        renderNearbyDistrictPills(opFiltered);

        // Apply 18-district passing-through filter (keeping only routes passing through the chosen district)
        let filtered = opFiltered;
        if (state.nearbyDistrictFilter !== 'ALL') {
          const dCode = state.nearbyDistrictFilter;
          filtered = [];
          for (const s of opFiltered) {
            const matchingRoutes = (s.routes || []).filter(r => (r.districts || []).includes(dCode));
            if (matchingRoutes.length > 0) {
              filtered.push({ ...s, routes: matchingRoutes });
            }
          }
        }

        const dedupStopsClosest = (stopsArr) => {
          const seen = new Set();
          const out = [];
          for (const s of stopsArr) {
            const keptRoutes = [];
            for (const r of (s.routes || [])) {
              const rUp = String(r.route || '').toUpperCase();
              const isJoint = (r.op === 'KMB' || r.op === 'CTB') && state.jointRoutesSet.has(rUp);
              const rKey = isJoint
                ? `JOINT|${rUp}`
                : `${r.op}|${rUp}|${r.boundHint || ''}`;
              if (!seen.has(rKey)) {
                seen.add(rKey);
                keptRoutes.push(r);
              }
            }
            if (keptRoutes.length > 0) {
              out.push({ ...s, routes: keptRoutes });
            }
          }
          return out;
        };

        // Update "隱藏重覆路線" button visual state
        const dedupBtn = document.getElementById('btn-nearby-dedup-routes');
        if (dedupBtn) {
          dedupBtn.setAttribute('aria-pressed', state.nearbyDedupRoutes ? 'true' : 'false');
          dedupBtn.className = state.nearbyDedupRoutes
            ? 'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-sky-500 bg-sky-600 text-white shadow-xs transition'
            : 'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition';
        }

        if (state.nearbyDedupRoutes) {
          filtered = dedupStopsClosest(filtered);
        }

        const normalizeNearbyStopName = (name) => String(name || '')
          .replace(/\s*[\(（][A-Z]{1,3}\d{2,4}[\)）]\s*$/i, '')
          .replace(/[（]/g, '(').replace(/[）]/g, ')')
          .replace(/[，,、]/g, ',')
          .replace(/\s+/g, '')
          .trim()
          .toLowerCase();

        const mergeNearbySameNameStops = (stopsArr, maxDistMeters = 100) => {
          const merged = [];
          for (const s of stopsArr) {
            const normTc = normalizeNearbyStopName(s.nameTc);
            const normEn = normalizeNearbyStopName(s.nameEn);
            let targetGrp = null;
            for (const g of merged) {
              const sameName = (normTc && g._normTc === normTc) || (!normTc && normEn && g._normEn === normEn);
              if (sameName && haversineMeters(g.lat, g.lng, s.lat, s.lng) <= maxDistMeters) {
                targetGrp = g;
                break;
              }
            }
            if (targetGrp) {
              if (!targetGrp.ops.includes(s.op)) targetGrp.ops.push(s.op);
              for (const r of (s.routes || [])) {
                const rKey = r.op === 'MTR'
                  ? `MTR|${r.mtrLine || r.route}`
                  : `${r.op}|${String(r.route || '').toUpperCase()}`;
                if (!targetGrp._routeKeys.has(rKey)) {
                  targetGrp._routeKeys.add(rKey);
                  targetGrp.routes.push({ ...r, _srcStop: s });
                }
              }
            } else {
              const rKeys = new Set();
              const initRoutes = [];
              for (const r of (s.routes || [])) {
                const rKey = r.op === 'MTR'
                  ? `MTR|${r.mtrLine || r.route}`
                  : `${r.op}|${String(r.route || '').toUpperCase()}`;
                if (!rKeys.has(rKey)) {
                  rKeys.add(rKey);
                  initRoutes.push({ ...r, _srcStop: s });
                }
              }
              merged.push({
                ...s,
                ops: [s.op],
                routes: initRoutes,
                _normTc: normTc,
                _normEn: normEn,
                _routeKeys: rKeys,
              });
            }
          }
          for (const g of merged) {
            g.routes.sort((a, b) => String(a.route || '').localeCompare(String(b.route || ''), undefined, { numeric: true, sensitivity: 'base' }));
          }
          return merged;
        };

        filtered = mergeNearbySameNameStops(filtered, 100);

        state.nearbyLastResults = filtered;
        if (summaryEl) {
          summaryEl.textContent = t('nearbySummary', filtered.length, rMeters);
        }

        // Plot markers on Leaflet map
        if (nearbyMap && nearbyStopsLayer) {
          nearbyStopsLayer.clearLayers();
          nearbyMarkerMap.clear();
          clearNearbySelectedHalo();
          for (const s of filtered) {
            const name = state.lang === 'tc' ? s.nameTc : s.nameEn;
            const rPreview = (s.routes || []).slice(0, 8).map(r => r.op === 'MTR' ? (state.lang === 'tc' ? r.labelTc : r.labelEn) : r.route).join(', ');
            const isSel = state.nearbySelectedStopId === s.id;
            const marker = L.circleMarker([s.lat, s.lng], {
              radius: isSel ? 10.5 : (s.op === 'MTR' ? 8 : 7),
              color: isSel ? '#0284c7' : '#ffffff',
              weight: isSel ? 3 : 1.5,
              fillColor: nearbyOpColor(s.op),
              fillOpacity: 0.92
            });
            marker.bindPopup(
              `<div style="font-size:12px;line-height:1.4;"><strong>${escHtml(name)}</strong><br/>` +
              `<span style="color:#0284c7;font-weight:600;">${formatDistanceMeters(s.dist)}</span> · ${escHtml(s.op)}` +
              (rPreview ? `<br/><span style="color:#475569;">${escHtml(rPreview)}${s.routes.length > 8 ? '…' : ''}</span>` : '') +
              `</div>`
            );
            marker.on('click', (ev) => {
              L.DomEvent.stopPropagation(ev);
              selectNearbyStop(s);
            });
            marker.addTo(nearbyStopsLayer);
            nearbyMarkerMap.set(s.id, marker);
          }
        }
        renderNearbySelectedStopCard();

        // Loading / Empty states
        if (state.nearbyStopsCatalog.length === 0 && state.fareDbStatus === 'loading') {
          container.innerHTML = `<div class="py-8 text-center text-xs text-slate-500 dark:text-slate-400">${escHtml(t('nearbyLoadingDb'))}</div>`;
          return;
        }

        if (filtered.length === 0) {
          container.innerHTML = `<div class="py-8 text-center text-xs text-slate-500 dark:text-slate-400">${escHtml(t('nearbyEmpty'))}</div>`;
          return;
        }

        // Render flat distance-sorted table, grouped-by-type tables, OR grouped-by-18-districts tables
        if (state.nearbyViewMode === 'district' && state.nearbyDistrictFilter === 'ALL') {
          const regionLabelMap = {
            HKI: t('regionHKI'),
            KLN: t('regionKLN'),
            NT: t('regionNT')
          };
          const sections = [];
          for (const distObj of HK_DISTRICTS_18) {
            const grpStops = [];
            for (const s of filtered) {
              const mRoutes = (s.routes || []).filter(r => (r.districts || []).includes(distObj.code));
              if (mRoutes.length > 0) {
                grpStops.push({ ...s, routes: mRoutes });
              }
            }
            if (grpStops.length === 0) continue;
            const dName = state.lang === 'tc' ? distObj.nameTc : distObj.nameEn;
            const regBadge = regionLabelMap[distObj.region] || distObj.region;
            sections.push(`
              <details open class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 overflow-hidden">
                <summary class="cursor-pointer select-none px-3 py-2 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition">
                  <div class="flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">${escHtml(regBadge)}</span>
                    <span class="text-xs font-bold text-slate-800 dark:text-slate-100">${escHtml(dName)}</span>
                    <span class="text-[11px] text-slate-400">(${grpStops.length})</span>
                  </div>
                  <span class="text-[11px] text-slate-400">▾</span>
                </summary>
                <div class="p-1.5">
                  ${renderNearbyTableHtml(grpStops)}
                </div>
              </details>
            `);
          }
          container.innerHTML = sections.length > 0
            ? `<p class="text-[11px] text-slate-400 dark:text-slate-500">${escHtml(t('nearbyClickRouteHint'))}</p>${sections.join('')}`
            : `<div class="py-8 text-center text-xs text-slate-500 dark:text-slate-400">${escHtml(t('nearbyEmpty'))}</div>`;
        } else if (state.nearbyViewMode === 'type' && state.nearbyOpFilter === 'ALL') {
          const order = ['MTR', 'KMB', 'CTB', 'GMB'];
          const sections = [];
          for (const op of order) {
            const grp = [];
            for (const s of filtered) {
              const mRoutes = (s.routes || []).filter(r => r.op === op);
              if (mRoutes.length > 0) {
                grp.push({ ...s, op, ops: [op], routes: mRoutes });
              }
            }
            if (grp.length === 0) continue;
            const titleKey = op === 'MTR' ? 'opMtr' : (op === 'KMB' ? 'opKmb' : (op === 'CTB' ? 'opCtb' : 'opGmb'));
            sections.push(`
              <div class="space-y-1.5">
                <div class="flex items-center justify-between px-1">
                  <div class="flex items-center gap-1.5">
                    ${nearbyOpBadgeHtml(op)}
                    <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${escHtml(t(titleKey))}</span>
                    <span class="text-[11px] text-slate-400">(${grp.length})</span>
                  </div>
                </div>
                ${renderNearbyTableHtml(grp)}
              </div>
            `);
          }
          container.innerHTML = `
            <p class="text-[11px] text-slate-400 dark:text-slate-500">${escHtml(t('nearbyClickRouteHint'))}</p>
            ${sections.join('')}
          `;
        } else {
          container.innerHTML = `
            <p class="text-[11px] text-slate-400 dark:text-slate-500">${escHtml(t('nearbyClickRouteHint'))}</p>
            ${renderNearbyTableHtml(filtered)}
          `;
        }
      }

      let nearbyPlaceSearchSeq = 0;
      let nearbyPlaceSearchResultsCache = [];

      function searchLocalCatalogPlaces(q) {
        const ql = q.toLowerCase();
        const hits = [];
        const seenNames = new Set();

        // 1. Saved places first
        for (const p of (state.savedPlaces || [])) {
          if (p.name.toLowerCase().includes(ql)) {
            hits.push({ name: p.name, sub: `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`, lat: p.lat, lng: p.lng, src: 'SAVED' });
            seenNames.add(p.name.toLowerCase());
          }
        }
        // 2. Transit stops catalog (MTR & bus/minibus stops with exact coordinates)
        for (const s of (state.nearbyStopsCatalog || [])) {
          const tc = s.nameTc || '';
          const en = s.nameEn || '';
          if (tc.toLowerCase().includes(ql) || en.toLowerCase().includes(ql)) {
            const label = state.lang === 'tc' ? (tc || en) : (en || tc);
            const normKey = label.toLowerCase();
            if (seenNames.has(normKey)) continue;
            seenNames.add(normKey);
            hits.push({
              name: label,
              sub: state.lang === 'tc' ? (en || s.op) : (tc || s.op),
              lat: s.lat,
              lng: s.lng,
              src: 'STOP'
            });
            if (hits.length >= 8) break;
          }
        }
        return hits;
      }

      async function fetchHkGovAlsPlaces(q) {
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 7000);
          const resp = await fetch(`https://www.als.ogcio.gov.hk/lookup?q=${encodeURIComponent(q)}&n=6`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal
          });
          clearTimeout(tid);
          if (!resp.ok) return [];
          const data = await resp.json();
          const list = Array.isArray(data?.SuggestedAddress) ? data.SuggestedAddress : [];
          const out = [];
          for (const item of list) {
            const pa = item?.Address?.PremisesAddress;
            const geo = pa?.GeospatialInformation;
            const gObj = Array.isArray(geo) ? geo[0] : geo;
            const lat = Number(gObj?.Latitude);
            const lng = Number(gObj?.Longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const chi = pa?.ChiPremisesAddress;
            const eng = pa?.EngPremisesAddress;
            const chiName = chi?.BuildingName || chi?.ChiEstate?.EstateName || chi?.ChiStreet?.StreetName || '';
            const engName = eng?.BuildingName || eng?.EngEstate?.EstateName || eng?.EngStreet?.StreetName || '';
            const chiSub = [chi?.ChiDistrict?.DcDistrict, chi?.ChiStreet?.StreetName, chi?.ChiStreet?.BuildingNoFrom].filter(Boolean).join(' ');
            const engSub = [eng?.EngStreet?.BuildingNoFrom, eng?.EngStreet?.StreetName, eng?.EngDistrict?.DcDistrict].filter(Boolean).join(' ');
            const name = state.lang === 'tc' ? (chiName || engName || q) : (engName || chiName || q);
            const sub = state.lang === 'tc' ? (chiSub || engSub) : (engSub || chiSub);
            out.push({ name, sub, lat, lng, src: 'GOV' });
          }
          return out;
        } catch (e) {
          return [];
        }
      }

      async function fetchNominatimHkPlaces(q) {
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 7000);
          const langParam = state.lang === 'tc' ? 'zh-HK,zh,en' : 'en,zh-HK';
          const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=hk&limit=6&accept-language=${encodeURIComponent(langParam)}&q=${encodeURIComponent(q)}`;
          const resp = await fetch(url, { signal: controller.signal });
          clearTimeout(tid);
          if (!resp.ok) return [];
          const list = await resp.json();
          if (!Array.isArray(list)) return [];
          return list
            .map(item => {
              const lat = Number(item.lat);
              const lng = Number(item.lon);
              if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
              const parts = String(item.display_name || '').split(',').map(s => s.trim()).filter(Boolean);
              return {
                name: parts[0] || q,
                sub: parts.slice(1, 4).join(', '),
                lat,
                lng,
                src: 'MAP'
              };
            })
            .filter(Boolean);
        } catch (e) {
          return [];
        }
      }

      function renderNearbyPlaceSearchResults(items, isLoading = false) {
        const box = document.getElementById('nearby-place-search-results');
        if (!box) return;
        nearbyPlaceSearchResultsCache = items;
        box.classList.remove('hidden');

        if (isLoading && items.length === 0) {
          box.innerHTML = `<div class="p-3 text-center text-xs text-slate-500 dark:text-slate-400">${escHtml(t('nearbySearchingPlace'))}</div>`;
          return;
        }
        if (items.length === 0) {
          box.innerHTML = `<div class="p-3 text-center text-xs text-slate-500 dark:text-slate-400">${escHtml(t('nearbySearchNoResult'))}</div>`;
          return;
        }

        const badgeFor = (src) => {
          if (src === 'GOV') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 shrink-0">${escHtml(t('nearbySrcGov'))}</span>`;
          if (src === 'MAP') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 shrink-0">${escHtml(t('nearbySrcMap'))}</span>`;
          if (src === 'SAVED') return `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 shrink-0">★</span>`;
          return `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 shrink-0">${escHtml(t('nearbySrcStop'))}</span>`;
        };

        box.innerHTML = items.map((item, idx) => `
          <button type="button" class="nb-place-result-item w-full text-left px-3 py-2 hover:bg-sky-50 dark:hover:bg-sky-900/30 flex items-center justify-between gap-2 transition" data-place-res-idx="${idx}">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">${escHtml(item.name)}</div>
              ${item.sub ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escHtml(item.sub)}</div>` : ''}
            </div>
            ${badgeFor(item.src)}
          </button>
        `).join('') + (isLoading ? `<div class="px-3 py-1.5 text-[10px] text-center text-slate-400">${escHtml(t('nearbySearchingPlace'))}</div>` : '');
      }

      async function executeNearbyPlaceSearch() {
        const input = document.getElementById('nearby-place-search-input');
        const q = (input?.value || '').trim();
        if (!q) {
          if (input) input.focus();
          return;
        }
        const seq = ++nearbyPlaceSearchSeq;

        // Show instant local stop/saved-place matches immediately while querying live HK geocoders
        const localHits = searchLocalCatalogPlaces(q);
        renderNearbyPlaceSearchResults(localHits, true);

        const [govRes, nomRes] = await Promise.allSettled([
          fetchHkGovAlsPlaces(q),
          fetchNominatimHkPlaces(q)
        ]);
        if (seq !== nearbyPlaceSearchSeq) return;

        const merged = [];
        const seenCoords = [];
        const addUnique = (arr) => {
          for (const item of arr) {
            const dup = seenCoords.some(c =>
              c.name === item.name.toLowerCase() && haversineMeters(c.lat, c.lng, item.lat, item.lng) < 80
            );
            if (!dup) {
              seenCoords.push({ name: item.name.toLowerCase(), lat: item.lat, lng: item.lng });
              merged.push(item);
            }
          }
        };

        if (govRes.status === 'fulfilled') addUnique(govRes.value);
        if (nomRes.status === 'fulfilled') addUnique(nomRes.value);
        addUnique(localHits);

        renderNearbyPlaceSearchResults(merged.slice(0, 12), false);
      }

      function renderSavedPlacesBar() {
        const bar = document.getElementById('nearby-saved-places-bar');
        const listEl = document.getElementById('nearby-saved-places-list');
        if (!bar || !listEl) return;
        if (!state.savedPlaces || state.savedPlaces.length === 0) {
          bar.classList.add('hidden');
          listEl.innerHTML = '';
          return;
        }
        bar.classList.remove('hidden');
        listEl.innerHTML = state.savedPlaces.map(p => `
          <span class="inline-flex items-center rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800/70 overflow-hidden">
            <button type="button" class="saved-place-jump px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-800/50 transition"
              data-place-id="${escHtml(p.id)}" title="${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}">
              ${escHtml(p.name)}
            </button>
            <button type="button" class="saved-place-del px-1.5 py-0.5 text-[10px] text-amber-600/80 dark:text-amber-300/80 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition"
              data-del-place-id="${escHtml(p.id)}" aria-label="Remove">
              ✕
            </button>
          </span>
        `).join('');
      }

      function saveCurrentNearbyPlace() {
        const input = document.getElementById('nearby-place-name-input');
        const form = document.getElementById('nearby-save-place-form');
        const name = (input?.value || '').trim();
        if (!name) {
          showToast(t('nearbyPlaceNameRequired'));
          if (input) input.focus();
          return;
        }
        const lat = Number(state.nearbyCenter.lat);
        const lng = Number(state.nearbyCenter.lng);
        const existingIdx = state.savedPlaces.findIndex(p => p.name === name);
        const entry = {
          id: existingIdx >= 0 ? state.savedPlaces[existingIdx].id : `place_${Date.now()}`,
          name,
          lat,
          lng
        };
        if (existingIdx >= 0) {
          state.savedPlaces[existingIdx] = entry;
        } else {
          state.savedPlaces.push(entry);
        }
        safeSetStorage(STORAGE_KEYS.SAVED_PLACES, state.savedPlaces);
        renderSavedPlacesBar();
        if (input) input.value = '';
        if (form) form.classList.add('hidden');
        showToast(t('nearbyPlaceSaved', name));
      }

      function removeSavedPlace(id) {
        const idx = state.savedPlaces.findIndex(p => p.id === id);
        if (idx < 0) return;
        const removed = state.savedPlaces.splice(idx, 1)[0];
        safeSetStorage(STORAGE_KEYS.SAVED_PLACES, state.savedPlaces);
        renderSavedPlacesBar();
        showToast(t('nearbyPlaceRemoved', removed.name));
      }

      function bindNearbyEvents() {
        if (CURRENT_PAGE !== 'nearby') return;
        const tabNearby = document.getElementById('tab-nearby');
        if (tabNearby) tabNearby.addEventListener('click', () => switchTab('nearby'));

        const gpsBtn = document.getElementById('btn-nearby-gps');
        if (gpsBtn) gpsBtn.addEventListener('click', triggerNearbyGps);

        const openSearchBtn = document.getElementById('btn-nearby-search-place');
        const searchPanel = document.getElementById('nearby-search-place-panel');
        const searchInput = document.getElementById('nearby-place-search-input');
        const doSearchBtn = document.getElementById('btn-nearby-do-search');
        const closeSearchBtn = document.getElementById('btn-nearby-close-search');
        const searchResBox = document.getElementById('nearby-place-search-results');

        if (openSearchBtn && searchPanel) {
          openSearchBtn?.addEventListener('click', () => {
            const isHidden = searchPanel.classList.contains('hidden');
            searchPanel.classList.toggle('hidden', !isHidden);
            if (isHidden && searchInput) searchInput.focus();
          });
        }
        if (closeSearchBtn && searchPanel) {
          closeSearchBtn?.addEventListener('click', () => {
            searchPanel.classList.add('hidden');
          });
        }
        if (doSearchBtn) {
          doSearchBtn?.addEventListener('click', executeNearbyPlaceSearch);
        }
        if (searchInput) {
          searchInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              executeNearbyPlaceSearch();
            }
          });
        }
        if (searchResBox) {
          searchResBox?.addEventListener('click', (e) => {
            const itemBtn = e.target.closest('.nb-place-result-item');
            if (!itemBtn) return;
            const idx = Number(itemBtn.getAttribute('data-place-res-idx'));
            const item = nearbyPlaceSearchResultsCache[idx];
            if (!item) return;
            setNearbyCenter(item.lat, item.lng, true);
            searchResBox.classList.add('hidden');
            if (searchPanel) searchPanel.classList.add('hidden');
            showToast(t('nearbySearchSelected', item.name));
          });
        }

        const openSaveBtn = document.getElementById('btn-nearby-save-place');
        const saveForm = document.getElementById('nearby-save-place-form');
        const placeNameInput = document.getElementById('nearby-place-name-input');
        const coordsPreview = document.getElementById('nearby-save-coords-preview');
        if (openSaveBtn && saveForm) {
          openSaveBtn?.addEventListener('click', () => {
            const isHidden = saveForm.classList.contains('hidden');
            saveForm.classList.toggle('hidden', !isHidden);
            if (isHidden) {
              if (coordsPreview) {
                coordsPreview.textContent = `${state.nearbyCenter.lat.toFixed(4)}, ${state.nearbyCenter.lng.toFixed(4)}`;
              }
              if (placeNameInput) placeNameInput.focus();
            }
          });
        }
        const confirmSaveBtn = document.getElementById('btn-nearby-confirm-save-place');
        if (confirmSaveBtn) confirmSaveBtn.addEventListener('click', saveCurrentNearbyPlace);
        const cancelSaveBtn = document.getElementById('btn-nearby-cancel-save-place');
        if (cancelSaveBtn && saveForm) {
          cancelSaveBtn?.addEventListener('click', () => {
            saveForm.classList.add('hidden');
            if (placeNameInput) placeNameInput.value = '';
          });
        }
        if (placeNameInput) {
          placeNameInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              saveCurrentNearbyPlace();
            }
          });
        }

        const savedPlacesList = document.getElementById('nearby-saved-places-list');
        if (savedPlacesList) {
          savedPlacesList?.addEventListener('click', (e) => {
            const delBtn = e.target.closest('.saved-place-del');
            if (delBtn) {
              const id = delBtn.getAttribute('data-del-place-id');
              if (id) removeSavedPlace(id);
              return;
            }
            const jumpBtn = e.target.closest('.saved-place-jump');
            if (jumpBtn) {
              const id = jumpBtn.getAttribute('data-place-id');
              const place = state.savedPlaces.find(p => p.id === id);
              if (place) {
                setNearbyCenter(place.lat, place.lng, true);
                showToast(t('nearbyJumpedToPlace', place.name));
              }
            }
          });
        }

        const updCenterBtn = document.getElementById('btn-nearby-update-center');
        if (updCenterBtn) {
          updCenterBtn?.addEventListener('click', () => {
            if (nearbyMap) {
              const c = nearbyMap.getCenter();
              setNearbyCenter(c.lat, c.lng, false);
              showToast(t('nearbyUpdatedToMapCenter'));
            }
          });
        }

        const selCard = document.getElementById('nearby-selected-stop-card');
        if (selCard) {
          selCard?.addEventListener('click', (e) => {
            if (e.target.closest('#btn-close-selected-stop')) {
              state.nearbySelectedStopId = null;
              renderNearbySelectedStopCard();
              clearNearbySelectedHalo();
              for (const [sid, m] of nearbyMarkerMap.entries()) {
                m.setStyle({ radius: sid.startsWith('MTR|') ? 8 : 7, color: '#ffffff', weight: 1.5 });
              }
              return;
            }
            const chip = e.target.closest('.nearby-route-chip');
            if (chip) {
              const sid = chip.getAttribute('data-nb-stop-id');
              const rOp = chip.getAttribute('data-nb-op');
              const rCode = chip.getAttribute('data-nb-route');
              const rMtr = chip.getAttribute('data-nb-mtr');
              const rBound = chip.getAttribute('data-nb-bound');
              const stopItem = state.nearbyLastResults.find(x => x.id === sid) || null;
              let exactStop = stopItem;
              if (stopItem && Array.isArray(stopItem.routes)) {
                const matchedR = stopItem.routes.find(r =>
                  r.op === rOp && String(r.route) === String(rCode) && (!rBound || !r.boundHint || r.boundHint === rBound)
                );
                if (matchedR && matchedR._srcStop) exactStop = matchedR._srcStop;
              }
              jumpFromNearbyRoute(rOp, rCode, rMtr, exactStop, rBound);
              return;
            }
            const distBtn = e.target.closest('.nearby-stop-dist');
            if (distBtn) {
              const sid = distBtn.getAttribute('data-nb-stop-id');
              const item = state.nearbyLastResults.find(x => x.id === sid);
              if (item) selectNearbyStop(item, { panToStop: true });
              return;
            }
            const stopBtn = e.target.closest('.nearby-stop-name');
            if (stopBtn) {
              const sid = stopBtn.getAttribute('data-nb-stop-id');
              const item = state.nearbyLastResults.find(x => x.id === sid);
              if (item) {
                selectNearbyStop(item, { panToStop: true });
                if (registerStopTap(`nb|${item.id}`)) {
                  openStopInGoogleMaps(item);
                }
              }
            }
          });
        }

        document.querySelectorAll('.nearby-radius-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const r = Number(btn.getAttribute('data-nearby-radius'));
            if (!r) return;
            state.nearbyRadius = r;
            document.querySelectorAll('.nearby-radius-btn').forEach(b => {
              const active = Number(b.getAttribute('data-nearby-radius')) === r;
              b.className = active
                ? 'nearby-radius-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm transition'
                : 'nearby-radius-btn px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition';
            });
            setNearbyCenter(state.nearbyCenter.lat, state.nearbyCenter.lng, true);
          });
        });

        document.querySelectorAll('.nearby-preset-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const lat = Number(btn.getAttribute('data-preset-lat'));
            const lng = Number(btn.getAttribute('data-preset-lng'));
            setNearbyCenter(lat, lng, true);
          });
        });

        const opPills = document.getElementById('nearby-op-pills');
        if (opPills) {
          opPills?.addEventListener('click', (e) => {
            const pill = e.target.closest('.nearby-op-pill');
            if (!pill) return;
            const op = pill.getAttribute('data-nearby-op');
            if (!op) return;
            state.nearbyOpFilter = op;
            opPills.querySelectorAll('.nearby-op-pill').forEach(p => {
              const active = p.getAttribute('data-nearby-op') === op;
              p.className = active
                ? 'nearby-op-pill px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0 transition'
                : 'nearby-op-pill px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0 transition';
            });
            renderNearbyView();
          });
        }

        const applyCustomNearbyRadius = () => {
          const inp = document.getElementById('nearby-custom-radius-input');
          if (!inp) return;
          const val = parseInt(inp.value, 10);
          if (Number.isNaN(val) || val < 50 || val > 5000) {
            showToast(state.lang === 'tc' ? '請輸入 50 至 5000 米的距離' : 'Please enter 50–5000m');
            return;
          }
          state.nearbyRadius = val;
          document.querySelectorAll('.nearby-radius-btn').forEach(b => {
            const r = Number(b.getAttribute('data-nearby-radius'));
            const active = r === val;
            b.className = active
              ? 'nearby-radius-btn px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm transition'
              : 'nearby-radius-btn px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition';
          });
          renderNearbyView();
          if (nearbyMap && nearbyRadiusCircle) {
            nearbyMap.fitBounds(nearbyRadiusCircle.getBounds(), { padding: [20, 20], maxZoom: 17 });
          }
        };
        document.getElementById('btn-nearby-custom-radius')?.addEventListener('click', applyCustomNearbyRadius);
        document.getElementById('nearby-custom-radius-input')?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            applyCustomNearbyRadius();
          }
        });

        const grpBtn = document.getElementById('btn-nearby-group-mode');
        if (grpBtn) {
          grpBtn?.addEventListener('click', () => {
            const modes = ['distance', 'type', 'district'];
            const nextIdx = (modes.indexOf(state.nearbyViewMode) + 1) % modes.length;
            state.nearbyViewMode = modes[nextIdx];
            renderNearbyView();
          });
        }

        const distShortcutBtn = document.getElementById('btn-nearby-district-mode-shortcut');
        if (distShortcutBtn) {
          distShortcutBtn?.addEventListener('click', () => {
            if (state.nearbyViewMode === 'district') {
              state.nearbyViewMode = 'distance';
            } else {
              state.nearbyDistrictFilter = 'ALL';
              state.nearbyViewMode = 'district';
            }
            renderNearbyView();
          });
        }

        const distPills = document.getElementById('nearby-district-pills');
        if (distPills) {
          distPills?.addEventListener('click', (e) => {
            const pill = e.target.closest('.nearby-dist-pill');
            if (!pill) return;
            const dc = pill.getAttribute('data-nearby-dist');
            if (!dc) return;
            state.nearbyDistrictFilter = dc;
            renderNearbyView();
          });
        }

        const resContainer = document.getElementById('nearby-results-container');
        if (resContainer) {
          resContainer?.addEventListener('click', (e) => {
            const chip = e.target.closest('.nearby-route-chip');
            if (chip) {
              const sid = chip.getAttribute('data-nb-stop-id');
              const stopItem = state.nearbyLastResults.find(x => x.id === sid) || null;
              const op = chip.getAttribute('data-nb-op');
              const route = chip.getAttribute('data-nb-route');
              const mtr = chip.getAttribute('data-nb-mtr');
              const boundHint = chip.getAttribute('data-nb-bound');
              jumpFromNearbyRoute(op, route, mtr, stopItem, boundHint);
              return;
            }
            const stopBtn = e.target.closest('.nearby-stop-name');
            if (stopBtn) {
              const sid = stopBtn.getAttribute('data-nb-stop-id');
              const item = state.nearbyLastResults.find(x => x.id === sid);
              if (item) {
                if (nearbyMap) {
                  nearbyMap.panTo([item.lat, item.lng], { animate: true });
                }
                if (registerStopTap(`nb|${item.id}`)) {
                  openStopInGoogleMaps(item);
                }
              }
            }
          });
        }
      }

      // =========================================================================
      // BACKUP & RESTORE (Works across Google Sites embeds & devices)
      // =========================================================================
      function buildBackupPayload() {
        return {
          v: 1,
          exportedAt: new Date().toISOString(),
          bookmarks: state.bookmarks || [],
          savedPlaces: state.savedPlaces || []
        };
      }

      function encodeBackupCode(obj) {
        const json = JSON.stringify(obj);
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return 'HKT1:' + btoa(bin);
      }

      function encodeBase64UrlPayload(obj) {
        const json = JSON.stringify(obj);
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }

      function decodeBase64UrlPayload(b64url) {
        try {
          let b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4) b64 += '=';
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const json = new TextDecoder().decode(bytes);
          const parsed = JSON.parse(json);
          if (!parsed || typeof parsed !== 'object') return null;
          return {
            bookmarks: Array.isArray(parsed.b) ? parsed.b : (Array.isArray(parsed.bookmarks) ? parsed.bookmarks : []),
            savedPlaces: Array.isArray(parsed.p) ? parsed.p : (Array.isArray(parsed.savedPlaces) ? parsed.savedPlaces : []),
          };
        } catch (e) {
          return null;
        }
      }

      function generatePersonalBookmarkUrl() {
        const compactPayload = {
          v: 1,
          b: state.bookmarks || [],
          p: state.savedPlaces || []
        };
        const token = encodeBase64UrlPayload(compactPayload);
        const hashStr = `#hkt=${token}`;
        try {
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', hashStr);
          } else {
            window.location.hash = hashStr;
          }
        } catch (e) {
          try { window.location.hash = hashStr; } catch (e2) { /* ignore */ }
        }
        const base = window.location.href.split('#')[0];
        return `${base}${hashStr}`;
      }

      function hydrateFromUrlSync() {
        try {
          let token = null;
          const hash = String(window.location.hash || '');
          const hashMatch = hash.match(/(?:^|[#&])hkt=([A-Za-z0-9\-_]+)/);
          if (hashMatch && hashMatch[1]) {
            token = hashMatch[1];
          } else {
            const sp = new URLSearchParams(window.location.search || '');
            if (sp.has('hkt')) token = sp.get('hkt');
          }
          if (!token) return false;
          const decoded = decodeBase64UrlPayload(token);
          if (!decoded) return false;
          state.bookmarks = decoded.bookmarks;
          state.savedPlaces = decoded.savedPlaces;
          safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
          safeSetStorage(STORAGE_KEYS.SAVED_PLACES, state.savedPlaces);
          setTimeout(() => {
            showToast(t('backupUrlLoaded', state.bookmarks.length, state.savedPlaces.length));
          }, 450);
          return true;
        } catch (e) {
          return false;
        }
      }

      function decodeBackupInput(rawStr) {
        const trimmed = String(rawStr || '').trim();
        if (!trimmed) return null;
        try {
          let parsed = null;
          if (trimmed.startsWith('HKT1:')) {
            const bin = atob(trimmed.slice(5).trim());
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const json = new TextDecoder().decode(bytes);
            parsed = JSON.parse(json);
          } else {
            parsed = JSON.parse(trimmed);
          }
          if (!parsed || typeof parsed !== 'object') return null;
          const bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : null;
          const savedPlaces = Array.isArray(parsed.savedPlaces) ? parsed.savedPlaces : null;
          if (!bookmarks && !savedPlaces) return null;
          return { bookmarks: bookmarks || [], savedPlaces: savedPlaces || [] };
        } catch (e) {
          return null;
        }
      }

      function applyRestoredBackup(data) {
        state.bookmarks = data.bookmarks;
        state.savedPlaces = data.savedPlaces;
        safeSetStorage(STORAGE_KEYS.BOOKMARKS, state.bookmarks);
        safeSetStorage(STORAGE_KEYS.SAVED_PLACES, state.savedPlaces);
        updateBookmarkBadge();
        renderSavedPlacesBar();
        if (state.activeTab === 'bookmarks') {
          renderBookmarksView();
          refreshAllBookmarkEtas();
        }
        if (state.selectedRoute && state.activeStops.length > 0) renderStopsList();
        if (state.selectedMtrLine) renderMtrStationsList();
        updateBackupModalUi();
        showToast(t('backupRestored', state.bookmarks.length, state.savedPlaces.length));
      }

      function updateBackupModalUi() {
        const statusEl = document.getElementById('backup-storage-status');
        const countsEl = document.getElementById('backup-counts-summary');
        const inputEl = document.getElementById('backup-code-input');
        if (inputEl) inputEl.placeholder = t('backupInputPlaceholder');
        if (countsEl) {
          countsEl.textContent = t('backupCounts', (state.bookmarks || []).length, (state.savedPlaces || []).length);
        }
        if (statusEl) {
          const isEmbedded = (() => {
            try { return window.self !== window.top; } catch (e) { return true; }
          })();
          if (isLocalStorageHealthy && !isEmbedded) {
            statusEl.className = 'rounded-xl p-2.5 border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-[11px] leading-relaxed';
            statusEl.textContent = t('backupStatusOk');
          } else {
            statusEl.className = 'rounded-xl p-2.5 border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed';
            statusEl.textContent = t('backupStatusRestricted');
          }
        }
      }

      function bindBackupEvents() {
        const modal = document.getElementById('backup-modal');
        const openBtn = document.getElementById('btn-open-backup');
        const closeBtn = document.getElementById('btn-close-backup');
        const copyBtn = document.getElementById('btn-copy-backup-code');
        const dlBtn = document.getElementById('btn-download-backup-json');
        const applyBtn = document.getElementById('btn-apply-backup-code');
        const fileInput = document.getElementById('backup-file-input');
        const codeInput = document.getElementById('backup-code-input');

        if (openBtn && modal) {
          openBtn?.addEventListener('click', () => {
            updateBackupModalUi();
            modal.classList.remove('hidden');
          });
        }
        if (closeBtn && modal) {
          closeBtn?.addEventListener('click', () => modal.classList.add('hidden'));
        }
        if (modal) {
          modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.add('hidden');
          });
        }
        const genUrlBtn = document.getElementById('btn-generate-bookmark-url');
        const urlOutWrap = document.getElementById('backup-url-output-wrap');
        const urlOutInput = document.getElementById('backup-url-output');
        const urlTipEl = document.getElementById('backup-url-tip');
        if (genUrlBtn) {
          genUrlBtn?.addEventListener('click', async () => {
            const fullUrl = generatePersonalBookmarkUrl();
            if (urlOutWrap) urlOutWrap.classList.remove('hidden');
            if (urlOutInput) urlOutInput.value = fullUrl;
            const isEmbedded = (() => {
              try { return window.self !== window.top; } catch (e) { return true; }
            })();
            if (urlTipEl) {
              urlTipEl.textContent = isEmbedded ? t('backupUrlTipEmbedded') : t('backupUrlTipStandalone');
            }
            let copied = false;
            try {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(fullUrl);
                copied = true;
              }
            } catch (e) { /* fallback */ }
            if (!copied && urlOutInput) {
              urlOutInput.focus();
              urlOutInput.select();
              try { document.execCommand('copy'); } catch (e) { /* ignore */ }
            }
            showToast(t('backupUrlCopied'));
          });
        }

        if (copyBtn) {
          copyBtn?.addEventListener('click', async () => {
            const code = encodeBackupCode(buildBackupPayload());
            if (codeInput) codeInput.value = code;
            let copied = false;
            try {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(code);
                copied = true;
              }
            } catch (e) { /* fallback below */ }
            if (!copied && codeInput) {
              codeInput.focus();
              codeInput.select();
              try { copied = document.execCommand('copy'); } catch (e) { /* ignore */ }
            }
            showToast(t('backupCopied'));
          });
        }
        if (dlBtn) {
          dlBtn?.addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(buildBackupPayload(), null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'hk_transit_backup.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast(t('backupDownloaded'));
          });
        }
        if (applyBtn && codeInput) {
          applyBtn?.addEventListener('click', () => {
            const parsed = decodeBackupInput(codeInput.value);
            if (!parsed) {
              showToast(t('backupInvalid'));
              return;
            }
            applyRestoredBackup(parsed);
            if (modal) modal.classList.add('hidden');
          });
        }
        if (fileInput) {
          fileInput?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              const parsed = decodeBackupInput(reader.result);
              if (!parsed) {
                showToast(t('backupInvalid'));
              } else {
                applyRestoredBackup(parsed);
                if (modal) modal.classList.add('hidden');
              }
              fileInput.value = '';
            };
            reader.readAsText(file);
          });
        }
      }

      // =========================================================================
      // INITIALIZATION
      // =========================================================================
      function init() {
        detectLocalStorageHealth();
        const loadedFromUrl = hydrateFromUrlSync();
        if (!loadedFromUrl) {
          state.bookmarks = safeGetStorage(STORAGE_KEYS.BOOKMARKS, []);
          state.savedPlaces = safeGetStorage(STORAGE_KEYS.SAVED_PLACES, []);
        }
        const lastNearby = safeGetStorage(STORAGE_KEYS.LAST_NEARBY_CENTER, null);
        if (lastNearby && Number.isFinite(Number(lastNearby.lat)) && Number.isFinite(Number(lastNearby.lng))) {
          state.nearbyCenter = { lat: Number(lastNearby.lat), lng: Number(lastNearby.lng) };
        }
        state.darkMode = safeGetStorage(STORAGE_KEYS.THEME, false);
        state.lang = safeGetStorage(STORAGE_KEYS.LANG, 'tc');

        applyTheme();
        updateBookmarkBadge();
        renderSavedPlacesBar();
        bindEvents();
        bindNearbyEvents();
        bindBackupEvents();
        applyLanguageToDom();
        startTimers();
        loadFareDatabase();
        loadAllRoutes();
        hydrateFromIndexedDb();

        if (CURRENT_PAGE === 'mtr') {
          renderMtrLinesList();
          const sp = new URLSearchParams(window.location.search);
          const qLine = sp.get('line');
          const qSta = sp.get('sta');
          const qDir = sp.get('dir');
          if (qDir === 'UP' || qDir === 'DOWN') state.mtrDirection = qDir;
          if (qLine) selectMtrLine(qLine.toUpperCase(), qSta ? qSta.toUpperCase() : null);
        } else if (CURRENT_PAGE === 'bookmarks') {
          renderBookmarksView();
          if (state.bookmarks.length > 0) refreshAllBookmarkEtas();
        } else if (CURRENT_PAGE === 'nearby') {
          initNearbyMapIfNeeded();
          renderNearbyView();
          setTimeout(() => { if (nearbyMap) nearbyMap.invalidateSize(); }, 180);
        }
      }

      document.addEventListener('DOMContentLoaded', init);
    })();
