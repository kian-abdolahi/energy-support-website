<?php
require_once __DIR__ . '/db.php';
require_admin();

$pdo = get_db();

// ---- Which range was requested? ----
$range = $_GET['range'] ?? '14d';
$allowedRanges = ['7d', '14d', '30d', '90d', 'year', 'all'];
if (!in_array($range, $allowedRanges, true)) {
    $range = '14d';
}

try {
    // ---- Total visits (all time, independent of the selected range) ----
    $total = (int) $pdo->query('SELECT COUNT(*) FROM site_visits')->fetchColumn();

    // ---- Resolve the range into a day-window + bucket size ----
    // Short/medium ranges are bucketed by day (readable as a daily trend).
    // Longer ranges are bucketed by month instead — a year of daily points
    // is too dense to read, and monthly is where that much data actually
    // means something.
    switch ($range) {
        case '7d':  $days = 7;   $bucket = 'day';   break;
        case '30d': $days = 30;  $bucket = 'day';   break;
        case '90d': $days = 90;  $bucket = 'day';   break;
        case 'year':
            $days = 365; $bucket = 'month'; break;
        case 'all':
            $earliest = $pdo->query('SELECT MIN(visited_at) FROM site_visits')->fetchColumn();
            $days = $earliest ? (int) ((time() - strtotime($earliest)) / 86400) + 1 : 14;
            $bucket = $days > 120 ? 'month' : 'day';
            break;
        case '14d':
        default:
            $days = 14; $bucket = 'day'; break;
    }
    // Belt-and-suspenders: these values only ever come from the switch
    // above, but force them to plain integers before they're interpolated
    // into SQL below, so there's no path for anything else to end up there.
    $days = (int) $days;

    // ---- Today's individual visits, for the "Busiest Hours" chart ----
    // Deliberately NOT aggregated by HOUR() in SQL: that would bucket by
    // the database server's timezone, which is UTC and generally isn't
    // the timezone of whoever is looking at this dashboard (admins here
    // browse from Iraq, Canada, and Europe). Sending the raw timestamps
    // lets the browser bucket by ITS OWN local hour instead, so the
    // chart matches whatever "9am" actually means for the person
    // looking at it. Also carries visitor_id so the chart can count
    // unique visitors per hour rather than raw page views.
    try {
        $hourStmt = $pdo->query('SELECT visited_at, visitor_id FROM site_visits WHERE DATE(visited_at) = CURDATE()');
    } catch (PDOException $e) {
        // visitor_id column not migrated in yet (sql/update-3-visitor-id.sql)
        $hourStmt = $pdo->query('SELECT visited_at, NULL AS visitor_id FROM site_visits WHERE DATE(visited_at) = CURDATE()');
    }
    $todayVisits = [];
    foreach ($hourStmt->fetchAll() as $row) {
        $todayVisits[] = ['t' => $row['visited_at'], 'v' => $row['visitor_id']];
    }

    // ---- Visits bucketed by day, or by month for longer ranges ----
    $byDay = [];
    if ($bucket === 'day') {
        $windowDays = $days - 1;
        $dayStmt = $pdo->query(
            "SELECT DATE(visited_at) AS d, COUNT(*) AS c
             FROM site_visits
             WHERE visited_at >= (NOW() - INTERVAL $windowDays DAY)
             GROUP BY DATE(visited_at)"
        );
        $byDayRaw = [];
        foreach ($dayStmt->fetchAll() as $row) {
            $byDayRaw[$row['d']] = (int) $row['c'];
        }
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = date('Y-m-d', strtotime("-$i days"));
            $byDay[] = ['date' => $date, 'count' => $byDayRaw[$date] ?? 0, 'unit' => 'day'];
        }
    } else {
        $monthsBack = (int) ($range === 'year' ? 12 : ceil($days / 30));
        $monthStmt = $pdo->query(
            "SELECT DATE_FORMAT(visited_at, '%Y-%m') AS m, COUNT(*) AS c
             FROM site_visits
             WHERE visited_at >= (NOW() - INTERVAL $monthsBack MONTH)
             GROUP BY DATE_FORMAT(visited_at, '%Y-%m')"
        );
        $byMonthRaw = [];
        foreach ($monthStmt->fetchAll() as $row) {
            $byMonthRaw[$row['m']] = (int) $row['c'];
        }
        for ($i = $monthsBack - 1; $i >= 0; $i--) {
            $ym = date('Y-m', strtotime("-$i months"));
            $byDay[] = ['date' => $ym, 'count' => $byMonthRaw[$ym] ?? 0, 'unit' => 'month'];
        }
    }

    // ---- Visits by page (all time, independent of the selected range) ----
    $pageStmt = $pdo->query('SELECT page, COUNT(*) AS c FROM site_visits GROUP BY page');
    $byPage = [];
    foreach ($pageStmt->fetchAll() as $row) {
        $byPage[$row['page']] = (int) $row['c'];
    }
    $topPage = null;
    $topPageCount = 0;
    foreach ($byPage as $p => $c) {
        if ($c > $topPageCount) { $topPage = $p; $topPageCount = $c; }
    }

    // ---- Unique visitors today (not raw page views) ----
    // "Views Today" should mean one person browsing five pages counts as
    // one, not five — that needs the visitor_id column from
    // sql/update-3-visitor-id.sql. If that migration hasn't been run
    // yet, fall back to a raw page-view count for today so this still
    // shows *something* meaningful rather than erroring out.
    try {
        $visitorsToday = (int) $pdo->query(
            "SELECT COUNT(DISTINCT visitor_id) FROM site_visits
             WHERE DATE(visited_at) = CURDATE() AND visitor_id IS NOT NULL"
        )->fetchColumn();
    } catch (PDOException $e) {
        $visitorsToday = (int) $pdo->query(
            "SELECT COUNT(*) FROM site_visits WHERE DATE(visited_at) = CURDATE()"
        )->fetchColumn();
    }

    json_out([
        'success' => true,
        'range' => $range,
        'total' => $total,
        'visitors_today' => $visitorsToday,
        'top_page' => $topPage,
        'top_page_count' => $topPageCount,
        'today_visits' => $todayVisits,
        'by_day' => $byDay,
        'by_page' => $byPage,
    ]);
} catch (PDOException $e) {
    // A missing table is a very likely first-time-setup issue (the
    // "site_visits" table is created by sql/update-2-site-visits.sql) —
    // surface a message that actually says what to do about it, instead
    // of a raw fatal error that leaves the charts blank with no clue why.
    $missingTable = strpos($e->getMessage(), "doesn't exist") !== false;
    json_out([
        'success' => false,
        'error' => $missingTable
            ? "The site_visits table hasn't been created yet. Run sql/update-2-site-visits.sql in phpMyAdmin (SQL tab), then reload this page."
            : 'Could not load analytics data.',
    ], 500);
}
