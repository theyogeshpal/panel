<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\AnnouncementType;
use App\Models\College;
use App\Models\department;
use App\Models\designation;
use App\Models\Employee;
use App\Models\SupportTicket;
use App\Services\CelebrationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class DashboardApiController extends Controller
{
    protected $celebrationService;

    public function __construct(CelebrationService $celebrationService)
    {
        $this->celebrationService = $celebrationService;
    }

    /**
     * Complete Dashboard Payload for Mobile Application
     * Combines metrics, announcements, submissions, celebrations, retirements, and analytics.
     * GET /api/v1/dashboard
     */
    public function getDashboardSummary(Request $request): JsonResponse
    {
        try {
            $metrics = $this->fetchMetricsData();
            $announcements = $this->fetchAnnouncementsData($request);
            $submissions = $this->fetchSubmissionsData($request);
            $celebrations = $this->fetchCelebrationsData();
            $retirements = $this->fetchRetirementsData();
            $analytics = $this->fetchAnalyticsData();

            return response()->json([
                'status' => 'success',
                'source' => 'VCSG_UUHF_LIVE_BACKEND',
                'timestamp' => Carbon::now()->toIso8601String(),
                'server_time' => Carbon::now()->format('h:i:s A'),
                'server_date' => Carbon::now()->format('l, d F Y'),
                'data' => [
                    'metrics' => $metrics,
                    'announcements' => $announcements,
                    'submissions' => $submissions,
                    'celebrations' => $celebrations,
                    'retirements' => $retirements,
                    'analytics' => $analytics,
                ],
            ], 200);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to load institutional dashboard data',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 1. Executive Metrics
     * GET /api/v1/dashboard/metrics
     */
    public function getMetrics(): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchMetricsData(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * 2. Announcements
     * GET /api/v1/dashboard/announcements
     */
    public function getAnnouncements(Request $request): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchAnnouncementsData($request),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * 3. Submissions & Filings
     * GET /api/v1/dashboard/submissions
     */
    public function getSubmissions(Request $request): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchSubmissionsData($request),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * 4. Celebrations & Milestones
     * GET /api/v1/dashboard/celebrations
     */
    public function getCelebrations(): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchCelebrationsData(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * 5. Superannuation / Retirements
     * GET /api/v1/dashboard/retirements
     */
    public function getRetirements(): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchRetirementsData(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /**
     * 6. Analytics Distributions
     * GET /api/v1/dashboard/analytics
     */
    public function getAnalytics(): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->fetchAnalyticsData(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 500);
        }
    }

    /* =========================================================================
     * HELPER DATA FETCHERS
     * ========================================================================= */

    private function fetchMetricsData(): array
    {
        $currentDate = date('Y-m-d');

        // Total active personnel
        $activeEmployeesCount = Employee::where('is_active', 1)
            ->where(function ($query) use ($currentDate) {
                $query->whereNull('exit_date')
                    ->orWhere('exit_date', '>=', $currentDate)
                    ->orWhere('exit_date', '0000-00-00');
            })
            ->count();
        if ($activeEmployeesCount === 0) {
            $activeEmployeesCount = Employee::count();
        }

        // Active departments
        $activeDeptsCount = department::where('status', 'Active')->count();
        if ($activeDeptsCount === 0) {
            $activeDeptsCount = department::count();
        }

        // Designation roles
        $designationsCount = designation::where('status', 'Active')->count();
        if ($designationsCount === 0) {
            $designationsCount = designation::count();
        }

        // Open support tickets
        $ticketCount = SupportTicket::where('ticket_status', 'open')->count();

        return [
            'total_active_personnel' => [
                'id' => 'personnel',
                'title' => 'Total Active Personnel',
                'value' => (string)$activeEmployeesCount,
                'badgeText' => '+8.4%',
                'badgeType' => 'success',
                'subtext' => 'Registered & verified employees',
            ],
            'active_departments' => [
                'id' => 'departments',
                'title' => 'Active Departments',
                'value' => (string)$activeDeptsCount,
                'badgeText' => 'Operational',
                'badgeType' => 'success',
                'subtext' => '100% Units operational',
            ],
            'designation_roles' => [
                'id' => 'designations',
                'title' => 'Designation Roles',
                'value' => (string)$designationsCount,
                'badgeText' => 'Standardized',
                'badgeType' => 'info',
                'subtext' => 'Role hierarchies configured',
            ],
            'open_support_tickets' => [
                'id' => 'tickets',
                'title' => 'Open Support Tickets',
                'value' => (string)$ticketCount,
                'badgeText' => 'Requires Action',
                'badgeType' => 'danger',
                'subtext' => 'View tickets list',
            ],
        ];
    }

    private function fetchAnnouncementsData(Request $request): array
    {
        $query = Announcement::with(['college:id,name', 'announcementType:id,name'])->latest();

        if ($request->filled('type_id') && $request->type_id !== 'all') {
            $query->where('announcement_type_id', $request->type_id);
        }

        $rawAnnouncements = $query->take(20)->get();

        $types = AnnouncementType::where('status', 'Active')->orderBy('id', 'asc')->get();
        $categories = [
            [
                'id' => 'all',
                'title' => 'All Announcements',
                'count' => Announcement::count(),
            ]
        ];

        foreach ($types as $t) {
            $categories[] = [
                'id' => $t->id == 1 ? 'general' : ($t->id == 4 ? 'academic' : (string)$t->id),
                'type_id' => $t->id,
                'title' => $t->name,
                'count' => Announcement::where('announcement_type_id', $t->id)->count(),
            ];
        }

        $items = [];
        $serial = 1;
        foreach ($rawAnnouncements as $a) {
            $departmentIds = array_filter(explode(',', (string)$a->department_id));
            if (count($departmentIds) > 0) {
                $deptNames = department::whereIn('id', $departmentIds)->pluck('department_name')->toArray();
                $publishedFor = implode(', ', $deptNames);
            } else {
                $publishedFor = 'All Department';
            }

            $typeName = optional($a->announcementType)->name ?: 'General Announcement';
            $typeId = ($a->announcement_type_id == 1) ? 'general' : (($a->announcement_type_id == 4) ? 'academic' : 'other');

            $items[] = [
                'id' => (string)$a->id,
                'serialNo' => $serial++,
                'title' => $a->title,
                'subtitle' => $a->summary ?: $a->title,
                'type' => $typeName,
                'typeId' => $typeId,
                'typeBadgeColor' => ($typeId === 'general') ? '#7C3AED' : '#D97706',
                'institute' => optional($a->college)->name ?: 'Main Campus, Bharsar',
                'publishedFor' => $publishedFor,
                'startDate' => $a->start_date ? Carbon::parse($a->start_date)->format('d-m-Y') : 'N/A',
                'endDate' => $a->end_date ? Carbon::parse($a->end_date)->format('d-m-Y') : 'N/A',
                'status' => $a->status ?: 'Active',
                'statusType' => 'success',
            ];
        }

        return [
            'categories' => $categories,
            'items' => $items,
        ];
    }

    private function fetchSubmissionsData(Request $request): array
    {
        $submissions = [];

        // 1. NOC Applications
        $nocs = DB::table('noc_applications')
            ->leftJoin('employees', 'noc_applications.employee_id', '=', 'employees.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'noc_applications.*',
                'employees.first_name',
                'employees.last_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name'
            )
            ->latest('noc_applications.id')
            ->take(5)
            ->get();

        foreach ($nocs as $n) {
            $submissions[] = [
                'id' => 'noc-' . $n->id,
                'applicationNo' => $n->application_number ?: ('NOC-' . str_pad($n->id, 4, '0', STR_PAD_LEFT)),
                'employeeName' => trim(($n->first_name ?? '') . ' ' . ($n->last_name ?? '')) ?: 'Institutional Employee',
                'employeeId' => 'EMP-' . $n->employee_id,
                'designation' => $n->designation_name ?: 'Staff',
                'department' => $n->department_name ?: 'Administration',
                'college' => $n->college_name ?: 'VCSG UUHF Bharsar',
                'title' => $n->title ?: 'NOC Application',
                'category' => 'NOC Application',
                'categoryType' => 'noc',
                'submissionDate' => $n->application_date ? Carbon::parse($n->application_date)->format('d-m-Y') : Carbon::now()->format('d-m-Y'),
                'status' => $n->status ?: 'Pending at Registrar',
                'statusVariant' => 'warning',
            ];
        }

        // 2. Recent Leave Applications
        $leaves = DB::table('leaves')
            ->leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name',
                'leave_types.leave_type as leave_type_title'
            )
            ->latest('leaves.id')
            ->take(5)
            ->get();

        foreach ($leaves as $l) {
            $submissions[] = [
                'id' => 'lv-' . $l->id,
                'applicationNo' => 'LV-' . Carbon::parse($l->created_at ?? now())->format('Ym') . '-' . str_pad($l->id, 4, '0', STR_PAD_LEFT),
                'employeeName' => trim(($l->first_name ?? '') . ' ' . ($l->last_name ?? '')) ?: 'Institutional Employee',
                'employeeId' => 'EMP-' . $l->employee_id,
                'designation' => $l->designation_name ?: 'Staff',
                'department' => $l->department_name ?: 'Administration',
                'college' => $l->college_name ?: 'College of Horticulture',
                'title' => $l->leave_type_title ? ($l->leave_type_title . ' Request') : 'Institutional Leave',
                'category' => $l->leave_type_title ?: 'Leave',
                'categoryType' => 'leave',
                'submissionDate' => $l->created_at ? Carbon::parse($l->created_at)->format('d-m-Y') : Carbon::now()->format('d-m-Y'),
                'leavePeriod' => ($l->total_days ?? '1') . ' Days (' . ($l->start_date ?? '') . ' to ' . ($l->end_date ?? '') . ')',
                'status' => $l->status ?: 'Pending Approval',
                'statusVariant' => ($l->status === 'Approved') ? 'success' : 'warning',
            ];
        }

        // 3. Attestation Form Data
        $attestations = DB::table('employee_attestation_form_data')
            ->leftJoin('employees', 'employee_attestation_form_data.employee_id', '=', 'employees.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_attestation_form_data.*',
                'employees.first_name',
                'employees.last_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name'
            )
            ->latest('employee_attestation_form_data.id')
            ->take(5)
            ->get();

        foreach ($attestations as $at) {
            $submissions[] = [
                'id' => 'att-' . $at->id,
                'applicationNo' => 'ATT-2026-' . str_pad($at->id, 4, '0', STR_PAD_LEFT),
                'employeeName' => trim(($at->first_name ?? '') . ' ' . ($at->last_name ?? '')) ?: 'Institutional Employee',
                'employeeId' => 'EMP-' . $at->employee_id,
                'designation' => $at->designation_name ?: 'Staff',
                'department' => $at->department_name ?: 'Administrative Section',
                'college' => $at->college_name ?: 'VCSG UUHF Bharsar',
                'title' => 'Annual Service Attestation & Residence Record',
                'category' => 'Attestation Form',
                'categoryType' => 'attestation',
                'submissionDate' => $at->created_at ? Carbon::parse($at->created_at)->format('d-m-Y') : Carbon::now()->format('d-m-Y'),
                'status' => ($at->status == 1 || $at->status == 2) ? 'Approved by Dean' : 'Pending Approval',
                'statusVariant' => ($at->status == 1 || $at->status == 2) ? 'success' : 'warning',
            ];
        }

        return [
            'total_count' => count($submissions),
            'items' => $submissions,
        ];
    }

    private function fetchCelebrationsData(): array
    {
        $today = Carbon::today();
        $celebrations = [];

        // Query upcoming birthdays in next 30 days
        $employees = Employee::with(['department:id,department_name', 'designation:id,designation_name', 'namePrefix:id,prefix_name'])
            ->where('is_active', 1)
            ->whereNotNull('date_of_birth')
            ->where('date_of_birth', '!=', '0000-00-00')
            ->take(50)
            ->get();

        foreach ($employees as $e) {
            $dob = CelebrationService::parseFlexibleDate($e->date_of_birth);
            if (!$dob) continue;

            $thisYearBday = Carbon::create($today->year, $dob->month, $dob->day)->startOfDay();
            if ($thisYearBday->lt($today)) {
                $thisYearBday->addYear();
            }

            $daysDiff = $today->diffInDays($thisYearBday, false);
            if ($daysDiff >= 0 && $daysDiff <= 30) {
                $prefix = optional($e->namePrefix)->prefix_name ? (optional($e->namePrefix)->prefix_name . ' ') : '';
                $fullName = $prefix . trim($e->first_name . ' ' . $e->last_name);
                $age = $thisYearBday->year - $dob->year;

                $celebrations[] = [
                    'id' => 'cel-' . $e->id,
                    'name' => $fullName,
                    'designation' => optional($e->designation)->designation_name ?: 'Staff Member',
                    'department' => optional($e->department)->department_name ?: 'General Section',
                    'type' => 'birthday',
                    'dateStr' => $thisYearBday->format('d M Y'),
                    'daysLeft' => (int)$daysDiff,
                    'age' => $age,
                    'email' => $e->email ?: 'staff@vcsguuhf.ac.in',
                ];
            }
        }

        // Sort by days left
        usort($celebrations, fn($a, $b) => $a['daysLeft'] <=> $b['daysLeft']);

        return [
            'total_count' => count($celebrations),
            'today_count' => count(array_filter($celebrations, fn($c) => $c['daysLeft'] === 0)),
            'items' => array_slice($celebrations, 0, 6),
        ];
    }

    private function fetchRetirementsData(): array
    {
        $today = Carbon::today()->format('Y-m-d');

        $retirees = Employee::with([
            'namePrefix:id,prefix_name',
            'department:id,department_name',
            'designation:id,designation_name',
            'college:id,name',
            'status:id,status_title'
        ])
            ->where('is_active', 1)
            ->whereNotNull('exit_date')
            ->where('exit_date', '!=', '')
            ->where('exit_date', '!=', '0000-00-00')
            ->where('exit_date', '>=', $today)
            ->orderBy('exit_date', 'asc')
            ->take(6)
            ->get();

        $items = [];
        $serial = 1;

        foreach ($retirees as $r) {
            $prefix = optional($r->namePrefix)->prefix_name ? (optional($r->namePrefix)->prefix_name . ' ') : '';
            $fullName = $prefix . trim($r->first_name . ' ' . $r->last_name);
            $exitDate = Carbon::parse($r->exit_date);
            $daysLeft = (int)Carbon::today()->diffInDays($exitDate, false);

            $items[] = [
                'id' => 'ret-' . $r->id,
                'staffId' => (string)$r->id,
                'serialNo' => $serial++,
                'name' => $fullName,
                'department' => optional($r->department)->department_name ?: 'Genetics and Plant Breeding',
                'designation' => optional($r->designation)->designation_name ?: 'Staff',
                'employmentType' => optional($r->status)->status_title ?: 'Regular',
                'retirementDate' => $exitDate->format('d/m/Y'),
                'daysLeft' => $daysLeft,
            ];
        }

        return [
            'total_count' => count($items),
            'items' => $items,
        ];
    }

    private function fetchAnalyticsData(): array
    {
        // Top 6 Departments
        $deptStats = DB::table('employees')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->select('departments.department_name as name', DB::raw('count(employees.id) as count'))
            ->whereNotNull('departments.department_name')
            ->groupBy('departments.department_name')
            ->orderByDesc('count')
            ->take(6)
            ->get();

        $totalEmployees = Employee::count() ?: 1;
        $deptColors = ['#4F46E5', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

        $formattedDepts = [];
        foreach ($deptStats as $idx => $d) {
            $pct = round(($d->count / $totalEmployees) * 100, 1);
            $formattedDepts[] = [
                'name' => $d->name,
                'count' => (int)$d->count,
                'percentage' => $pct,
                'color' => $deptColors[$idx % count($deptColors)],
            ];
        }

        // Top 6 Designations
        $desigStats = DB::table('employees')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('designations.designation_name as name', DB::raw('count(employees.id) as count'))
            ->whereNotNull('designations.designation_name')
            ->groupBy('designations.designation_name')
            ->orderByDesc('count')
            ->take(6)
            ->get();

        $desigColors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899', '#64748B'];
        $formattedDesigs = [];
        foreach ($desigStats as $idx => $ds) {
            $pct = round(($ds->count / $totalEmployees) * 100, 1);
            $formattedDesigs[] = [
                'name' => $ds->name,
                'count' => (int)$ds->count,
                'percentage' => $pct,
                'color' => $desigColors[$idx % count($desigColors)],
            ];
        }

        return [
            'departments' => $formattedDepts,
            'designations' => $formattedDesigs,
        ];
    }

    /**
     * Employee Panel Dashboard Payload
     * GET /api/v1/employee/dashboard?user_id=...
     */
    public function getEmployeeDashboard(Request $request): JsonResponse
    {
        try {
            $userId = (int) $request->query('user_id', 0);
            $employee = Employee::with(['department', 'designation', 'college', 'user'])
                ->where('id', $userId)
                ->first();

            $deptName = $employee?->department?->department_name ?? 'Department';
            $collegeName = $employee?->college?->name ?? 'University Campus';
            $desigName = $employee?->designation?->designation_name ?? 'Employee';
            $fullName = $employee
                ? trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''))
                : 'Employee';

            // Celebrations (department-scoped if available, otherwise general)
            $celebrations = $this->fetchCelebrationsData();

            // Announcements
            $announcements = $this->fetchAnnouncementsData($request);

            // Upcoming holidays
            $upcomingHolidays = [];
            try {
                $upcomingHolidays = DB::table('holidays')
                    ->where('is_publish', 1)
                    ->whereDate('start_date', '>=', Carbon::today()->toDateString())
                    ->orderBy('start_date')
                    ->take(5)
                    ->get()
                    ->map(fn($h) => [
                        'id' => $h->id,
                        'event_name' => $h->event_name ?? 'Holiday',
                        'start_date' => $h->start_date,
                        'end_date' => $h->end_date ?? $h->start_date,
                    ])
                    ->values()
                    ->toArray();
            } catch (Throwable $e) {
                $upcomingHolidays = [];
            }

            // Active Logistic Complaints (Support Tickets)
            $activeComplaints = [];
            try {
                if ($employee) {
                    $activeComplaints = SupportTicket::where('employee_id', $employee->id)
                        ->whereIn('ticket_status', ['open', 'pending', 'Open', 'Pending'])
                        ->latest()
                        ->take(10)
                        ->get()
                        ->map(fn($t) => [
                            'id' => $t->id,
                            'ticket_code' => $t->ticket_code ?? ('TKT-' . $t->id),
                            'subject' => $t->subject ?? 'Logistic Complaint',
                            'status' => $t->ticket_status ?? 'open',
                            'created_at' => $t->created_at ? Carbon::parse($t->created_at)->format('d M Y') : '',
                        ])
                        ->values()
                        ->toArray();
                }
            } catch (Throwable $e) {
                $activeComplaints = [];
            }

            // Payslip count
            $payslipCount = 0;
            try {
                if ($employee) {
                    $payslipCount = (int) DB::table('payslips')->where('employee_id', $employee->id)->count();
                }
            } catch (Throwable $e) {
                $payslipCount = 0;
            }

            return response()->json([
                'status' => 'success',
                'server_time' => Carbon::now()->format('h:i:s A'),
                'server_date' => Carbon::now()->format('d M Y'),
                'server_day' => Carbon::now()->format('l'),
                'data' => [
                    'employee' => [
                        'id' => $employee?->id ?? $userId,
                        'name' => $fullName,
                        'designation' => $desigName,
                        'department' => $deptName,
                        'college' => $collegeName,
                        'profile_photo' => $employee?->user?->profile_photo ? asset($employee->user->profile_photo) : null,
                        'last_login' => $employee?->user?->last_login_date ?? Carbon::now()->toDateTimeString(),
                    ],
                    'celebrations' => $celebrations,
                    'summary' => [
                        'payslip_count' => $payslipCount,
                        'announcements_count' => count($announcements),
                        'upcoming_holidays_count' => count($upcomingHolidays),
                    ],
                    'upcoming_holidays' => $upcomingHolidays,
                    'active_complaints' => $activeComplaints,
                    'announcements' => $announcements,
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to load employee dashboard: ' . $e->getMessage(),
            ], 500);
        }
    }
}
