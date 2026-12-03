<?php

namespace App\Traits;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

trait LeaveFormatTrait
{
    /**
     * Safely formats a (possibly comma-separated) date string to d-m-Y format.
     */
    public function formatDateField(?string $value): string
    {
        if (empty($value)) {
            return '';
        }

        try {
            if (str_contains($value, ',')) {
                $dates = explode(',', $value);
                $formatted = array_map(function ($d) {
                    $trimmed = trim($d);
                    return $trimmed ? Carbon::parse($trimmed)->format('d-m-Y') : '';
                }, $dates);
                return implode(', ', array_filter($formatted));
            }
            return Carbon::parse($value)->format('d-m-Y');
        } catch (\Exception $e) {
            return (string) $value;
        }
    }

    /**
     * Resolves the full name for an employee from custom or relational fields.
     */
    public function resolveEmployeeName($row): string
    {
        if (!empty($row->employee_name_custom)) {
            return $row->employee_name_custom;
        }

        if (isset($row->employee)) {
            $prefix = $row->employee->prefix->prefix_name ?? '';
            $first  = $row->employee->first_name ?? '';
            $last   = $row->employee->last_name ?? '';
            $full   = trim("{$prefix} {$first} {$last}");
            return $full ?: ($row->employee->full_name ?? 'N/A');
        }

        return trim(($row->first_name ?? '') . ' ' . ($row->last_name ?? '')) ?: 'N/A';
    }

    /**
     * Resolves the department name from custom or relational fields.
     */
    public function resolveDepartmentName($row): string
    {
        if (!empty($row->department_name_custom)) {
            return $row->department_name_custom;
        }

        if (isset($row->department->department_name)) {
            return $row->department->department_name;
        }

        return $row->department_name ?? 'N/A';
    }

    /**
     * Renders HTML badge for leave status.
     */
    public function renderStatusBadge(?string $status): string
    {
        $st = strtolower(trim($status ?? ''));
        if ($st === 'approved') {
            return '<span class="badge bg-success text-white p-2">Approved</span>';
        } elseif ($st === 'rejected') {
            return '<span class="badge bg-danger text-white p-2">Rejected</span>';
        } elseif ($st === 'forwarded') {
            return '<span class="badge bg-info text-white p-2">Forwarded</span>';
        }
        return '<span class="badge bg-warning text-white p-2">Pending</span>';
    }

    /**
     * Returns the formatted name and ID of the approving / forwarding / rejecting authority.
     */
    public function getAuthorityIdentifier($user = null, ?string $fallbackRole = 'Authority'): string
    {
        $user = $user ?? auth()->user();
        if (!$user) {
            return $fallbackRole ?: 'Authority';
        }

        $authEmp = \Illuminate\Support\Facades\DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where(function ($q) use ($user) {
                $q->where('employees.id', $user->id);
                if (!empty($user->email)) {
                    $q->orWhere('employees.email', $user->email);
                }
                if (!empty($user->username)) {
                    $q->orWhere('employees.staff_id', $user->username);
                }
            })
            ->select('employees.*', 'name_prefixes.prefix_name')
            ->first();

        if ($authEmp) {
            $prefix = $authEmp->prefix_name ? trim($authEmp->prefix_name) . ' ' : '';
            $name = trim($prefix . $authEmp->first_name . ' ' . $authEmp->last_name);
            $staffId = !empty($authEmp->staff_id) ? $authEmp->staff_id : ('ID: ' . $authEmp->id);
            return ($name ?: ($user->username ?? $fallbackRole)) . " (ID: {$staffId})";
        }

        $userName = trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: ($user->name ?? $user->username ?? $fallbackRole);
        return $userName . " (ID: {$user->id})";
    }

    /**
     * Returns the Employee ID (or User ID) integer of the approving / forwarding / rejecting authority.
     */
    public function getAuthorityEmployeeId($user = null): ?int
    {
        $user = $user ?? auth()->user();
        if (!$user) {
            return null;
        }

        $authEmp = \Illuminate\Support\Facades\DB::table('employees')
            ->where(function ($q) use ($user) {
                if (!empty($user->id)) {
                    $q->where('id', $user->id);
                }
                if (!empty($user->email)) {
                    $q->orWhere('email', $user->email);
                }
                if (!empty($user->username)) {
                    $q->orWhere('staff_id', $user->username);
                }
            })
            ->first();

        return $authEmp ? (int)$authEmp->id : (int)$user->id;
    }

    /**
     * Returns the HOD Employee ID for a department, falling back to current user.
     */
    public function getHodEmployeeId($departmentId = null, $user = null): ?int
    {
        $user = $user ?? auth()->user();
        if ($departmentId) {
            $hod = \Illuminate\Support\Facades\DB::table('department_heads')
                ->where('department_id', $departmentId)
                ->where('status', 1)
                ->value('department_head');
            if ($hod) {
                return (int)$hod;
            }
        }
        return $this->getAuthorityEmployeeId($user);
    }

    /**
     * Returns the Registrar Employee ID, falling back to current user.
     */
    public function getRegistrarEmployeeId($user = null): ?int
    {
        $user = $user ?? auth()->user();
        $authId = $this->getAuthorityEmployeeId($user);
        $regId = \Illuminate\Support\Facades\DB::table('employees')
            ->whereIn('designation_id', function ($q) {
                $q->select('id')->from('designations')->where('designation_name', 'LIKE', '%REGISTRAR%');
            })
            ->value('id');
        return $regId ? (int)$regId : $authId;
    }

    /**
     * Returns the Vice Chancellor Employee ID, falling back to current user.
     */
    public function getVCEmployeeId($user = null): ?int
    {
        $user = $user ?? auth()->user();
        $authId = $this->getAuthorityEmployeeId($user);
        $vcId = \Illuminate\Support\Facades\DB::table('employees')
            ->whereIn('designation_id', function ($q) {
                $q->select('id')->from('designations')->where('designation_name', 'LIKE', '%VICE CHANCELLOR%');
            })
            ->value('id');
        return $vcId ? (int)$vcId : $authId;
    }

    /**
     * Records an audit step into $updateData for the leave record:
     * Appends to forwarded_by_ids (if forwarded), sets approved_by_id / rejected_by_id,
     * and updates the JSON action_history_log.
     */
    public function recordLeaveAuditAction(array &$updateData, $leave, string $action, $user = null, ?string $role = 'Authority', ?string $comment = null): void
    {
        $user = $user ?? auth()->user();
        $authId = $this->getAuthorityEmployeeId($user);

        // Fetch employee details for accurate staff_id / name
        $authEmp = \Illuminate\Support\Facades\DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where(function ($q) use ($user) {
                $q->where('employees.id', $user->id);
                if (!empty($user->email)) {
                    $q->orWhere('employees.email', $user->email);
                }
                if (!empty($user->username)) {
                    $q->orWhere('employees.staff_id', $user->username);
                }
            })
            ->select('employees.*', 'name_prefixes.prefix_name')
            ->first();

        $staffCode = $authEmp && !empty($authEmp->staff_id) ? $authEmp->staff_id : "ID: {$authId}";
        $cleanName = $authEmp ? trim(($authEmp->prefix_name ?? '') . ' ' . $authEmp->first_name . ' ' . $authEmp->last_name) : ($user->name ?? $user->username ?? $role);

        $actionNormalized = ucfirst(strtolower(trim($action)));

        // Handle action_history_log (JSON array of steps)
        $existingLog = [];
        if (!empty($leave->action_history_log)) {
            $decoded = json_decode($leave->action_history_log, true);
            if (is_array($decoded)) {
                $existingLog = $decoded;
            }
        }

        $existingLog[] = [
            'action'      => $actionNormalized,
            'role'        => $role ?: 'Authority',
            'by_name'     => $cleanName,
            'by_staff_id' => $staffCode,
            'by_id'       => $authId,
            'comment'     => $comment ?: null,
            'timestamp'   => now()->toDateTimeString(),
        ];

        $updateData['action_history_log'] = json_encode($existingLog, JSON_UNESCAPED_UNICODE);
    }

    /**
     * Formats an authority column (HOD, Reg, VC) into a HTML block with status badge, name, and date & time.
     */
    public static function formatAuthorityHtml($row, string $type): string
    {
        if (!$row) {
            return '<span class="text-white-50" style="font-size: 14px; font-weight: bold;">&mdash;</span>';
        }

        $log = [];
        if (!empty($row->action_history_log)) {
            $decoded = is_string($row->action_history_log) ? json_decode($row->action_history_log, true) : $row->action_history_log;
            if (is_array($decoded)) {
                $log = $decoded;
            }
        }

        $entry = null;
        for ($i = count($log) - 1; $i >= 0; $i--) {
            $role = strtolower($log[$i]['role'] ?? '');
            $isHod = (str_contains($role, 'hod') || str_contains($role, 'authority'))
                && !str_contains($role, 'registrar') && !str_contains($role, 'reg')
                && !str_contains($role, 'vice') && !str_contains($role, 'chancellor') && !str_contains($role, 'vc');
            $isReg = str_contains($role, 'registrar') || str_contains($role, 'reg');
            $isVc = str_contains($role, 'vice') || str_contains($role, 'chancellor') || str_contains($role, 'vc');

            if ($type === 'hod' && $isHod) {
                $entry = $log[$i];
                break;
            }
            if ($type === 'reg' && $isReg) {
                $entry = $log[$i];
                break;
            }
            if ($type === 'vc' && $isVc) {
                $entry = $log[$i];
                break;
            }
        }

        $status = null;
        $name = null;
        $date = null;

        if ($entry) {
            $status = ucfirst(strtolower(trim($entry['action'] ?? '')));
            $name = trim($entry['by_name'] ?? '');
            if (!empty($entry['timestamp'])) {
                try {
                    $date = Carbon::parse($entry['timestamp'])->format('d-m-Y h:i A');
                } catch (\Exception $e) {
                    $date = (string)$entry['timestamp'];
                }
            }
        }

        // Fallback to table columns and smart defaults
        if ($type === 'hod') {
            $hodStatus = $row->hod_Approval_status ?? $row->I_Approval_status ?? null;
            if (!$status && !empty($hodStatus)) {
                $status = ucfirst(strtolower(trim($hodStatus)));
            }
            if (!$name && !empty($row->hod_name)) {
                $name = trim($row->hod_name);
            }
            $hodApprovedBy = $row->hod_Approval_approved_by ?? $row->I_Approved_by ?? null;
            if (!$name && !empty($hodApprovedBy)) {
                $hEmp = DB::table('employees')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->where('employees.id', $hodApprovedBy)
                    ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                    ->first();
                if ($hEmp && !empty($hEmp->full_name)) {
                    $name = $hEmp->full_name;
                }
            }
            if (!$name && !empty($row->approved_by) && ($status === 'Forwarded' || strtolower($hodStatus ?? '') === 'forwarded')) {
                $name = trim($row->approved_by);
            }
            if (!$name && !empty($row->department_id)) {
                $deptHodEmpId = DB::table('department_heads')
                    ->where('department_id', $row->department_id)
                    ->where('status', 1)
                    ->value('department_head');
                if ($deptHodEmpId) {
                    $dh = DB::table('employees')
                        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                        ->where('employees.id', $deptHodEmpId)
                        ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                        ->first();
                    if ($dh && !empty($dh->full_name)) {
                        $name = $dh->full_name;
                    }
                }
            }

            // If applicant themselves is HOD and hod_Approval_status is empty
            $isApplicantHOD = false;
            if (!empty($row->employee_id)) {
                $isApplicantHOD = DB::table('department_heads')
                    ->where('department_head', $row->employee_id)
                    ->where('status', 1)
                    ->exists();
            }

            if ($isApplicantHOD && empty($hodStatus)) {
                if (!$status) {
                    $status = 'Forwarded';
                }
                if (!$name) {
                    $name = trim(($row->first_name ?? '') . ' ' . ($row->last_name ?? ''));
                }
                if (!$date && !empty($row->created_at)) {
                    try {
                        $date = Carbon::parse($row->created_at)->format('d-m-Y h:i A');
                    } catch (\Exception $e) {
                        $date = (string)$row->created_at;
                    }
                }
            }

            $regApprovedBy = $row->registrar_Approval_approved_by ?? $row->II_Approved_by ?? null;
            $vcApprovedBy = $row->vc_Approval_approved_by ?? $row->III_Approved_by ?? null;
            $regStatus = $row->registrar_Approval_status ?? $row->II_Approval_status ?? null;
            $vcStatus = $row->vc_Approval_status ?? $row->III_Approval_status ?? null;

            // If leave has reached Registrar or VC or has been forwarded, but hod status is not explicitly set, it was forwarded by HOD
            if (!$status && (!empty($regApprovedBy) || !empty($vcApprovedBy) || strtolower($row->status ?? '') === 'forwarded' || strtolower($regStatus ?? '') === 'forwarded')) {
                $status = 'Forwarded';
            }

            if (!$status) {
                $status = 'Pending';
            }

            if (!$date) {
                $rawDate = $row->hod_Approval_approved_date ?? $row->I_Approval_approved_date ?? $row->hod_Approval_rejected_date ?? $row->I_Approval_rejected_date ?? null;
                if (!$rawDate && ($status === 'Forwarded' || strtolower($hodStatus ?? '') === 'forwarded') && !empty($row->action_date)) {
                    $rawDate = $row->action_date;
                }
                if (!$rawDate && !empty($row->created_at)) {
                    $rawDate = $row->created_at;
                }
                if ($rawDate) {
                    try {
                        $date = Carbon::parse($rawDate)->format('d-m-Y h:i A');
                    } catch (\Exception $e) {
                        $date = (string)$rawDate;
                    }
                }
            }
        } elseif ($type === 'reg') {
            $regStatus = $row->registrar_Approval_status ?? $row->II_Approval_status ?? null;
            $vcApprovedBy = $row->vc_Approval_approved_by ?? $row->III_Approved_by ?? null;
            $vcStatus = $row->vc_Approval_status ?? $row->III_Approval_status ?? null;
            $regApprovedBy = $row->registrar_Approval_approved_by ?? $row->II_Approved_by ?? null;

            if (!$status && !empty($regStatus)) {
                $status = ucfirst(strtolower(trim($regStatus)));
            }
            if (!$status && (!empty($vcApprovedBy) || !empty($vcStatus))) {
                $status = 'Forwarded';
            }
            if (!$status) {
                $status = 'Pending';
            }

            if (!$name && !empty($row->reg_name)) {
                $name = trim($row->reg_name);
            }
            if (!$name && !empty($regApprovedBy)) {
                $rEmp = DB::table('employees')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->where('employees.id', $regApprovedBy)
                    ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                    ->first();
                if ($rEmp && !empty($rEmp->full_name)) {
                    $name = $rEmp->full_name;
                }
            }
            if (!$name) {
                $regEmp = DB::table('employees')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->whereIn('employees.designation_id', function ($q) {
                        $q->select('id')->from('designations')->where('designation_name', 'LIKE', '%REGISTRAR%');
                    })
                    ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                    ->first();
                if ($regEmp && !empty($regEmp->full_name)) {
                    $name = $regEmp->full_name;
                }
            }
            if (!$date) {
                $rawDate = $row->registrar_Approval_approved_date ?? $row->II_Approval_approved_date ?? $row->registrar_Approval_rejected_date ?? $row->II_Approval_rejected_date ?? null;
                if (!$rawDate && !empty($row->action_date) && (strtolower($regStatus ?? '') === 'approved' || strtolower($regStatus ?? '') === 'forwarded' || strtolower($regStatus ?? '') === 'rejected')) {
                    $rawDate = $row->action_date;
                }
                if (!$rawDate) {
                    $rawDate = $row->hod_Approval_approved_date ?? $row->I_Approval_forward_date ?? $row->created_at ?? null;
                }
                if ($rawDate) {
                    try {
                        $date = Carbon::parse($rawDate)->format('d-m-Y h:i A');
                    } catch (\Exception $e) {
                        $date = (string)$rawDate;
                    }
                }
            }
        } elseif ($type === 'vc') {
            $vcStatus = $row->vc_Approval_status ?? $row->III_Approval_status ?? null;
            $vcApprovedBy = $row->vc_Approval_approved_by ?? $row->III_Approved_by ?? null;

            if (!$status && !empty($vcStatus)) {
                $status = ucfirst(strtolower(trim($vcStatus)));
            }
            if (!$name && !empty($row->vc_name)) {
                $name = trim($row->vc_name);
            }
            if (!$name && !empty($vcApprovedBy)) {
                $vEmp = DB::table('employees')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->where('employees.id', $vcApprovedBy)
                    ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                    ->first();
                if ($vEmp && !empty($vEmp->full_name)) {
                    $name = $vEmp->full_name;
                }
            }
            if (!$name && !empty($vcStatus)) {
                $vcEmp = DB::table('employees')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->whereIn('employees.designation_id', function ($q) {
                        $q->select('id')->from('designations')->where('designation_name', 'LIKE', '%VICE CHANCELLOR%');
                    })
                    ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as full_name"))
                    ->first();
                if ($vcEmp && !empty($vcEmp->full_name)) {
                    $name = $vcEmp->full_name;
                }
            }
            if (!$date) {
                $rawDate = $row->vc_Approval_approved_date ?? $row->III_Approval_approved_date ?? $row->vc_Approval_rejected_date ?? $row->III_Approval_rejected_date ?? null;
                if (!$rawDate && !empty($row->action_date) && (strtolower($vcStatus ?? '') === 'approved' || strtolower($vcStatus ?? '') === 'rejected')) {
                    $rawDate = $row->action_date;
                }
                if (!$rawDate && !empty($vcStatus)) {
                    $rawDate = $row->registrar_Approval_approved_date ?? $row->II_Approval_forward_date ?? $row->created_at ?? null;
                }
                if ($rawDate) {
                    try {
                        $date = Carbon::parse($rawDate)->format('d-m-Y h:i A');
                    } catch (\Exception $e) {
                        $date = (string)$rawDate;
                    }
                }
            }
        }

        if (!$status && !$name && !$date) {
            return '<span class="text-white-50" style="font-size: 14px; font-weight: bold;">&mdash;</span>';
        }

        $badge = '';
        $stLower = strtolower($status ?? '');
        if ($stLower === 'approved') {
            $badge = '<span class="badge badge-success bg-success text-white shadow-sm" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px;"><i class="fa fa-check-circle mr-1"></i> Approved</span>';
        } elseif ($stLower === 'forwarded') {
            $badge = '<span class="badge badge-info bg-info text-white shadow-sm" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px;"><i class="fa fa-share mr-1"></i> Forwarded</span>';
        } elseif ($stLower === 'rejected') {
            $badge = '<span class="badge badge-danger bg-danger text-white shadow-sm" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px;"><i class="fa fa-times-circle mr-1"></i> Rejected</span>';
        } elseif ($stLower === 'pending') {
            $badge = '<span class="badge badge-warning bg-warning text-dark shadow-sm" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px;"><i class="fa fa-clock-o mr-1"></i> Pending</span>';
        } elseif (!empty($status)) {
            $badge = '<span class="badge badge-secondary shadow-sm" style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 4px;">' . e($status) . '</span>';
        }

        $html = '<div style="line-height: 1.35; min-width: 130px;">';
        if ($badge) {
            $html .= '<div>' . $badge . '</div>';
        }
        if ($name) {
            $html .= '<div style="font-size: 11px; font-weight: 600; color: #ffffff; margin-top: 4px; white-space: nowrap;"><i class="fa fa-user mr-1 text-info"></i>' . e($name) . '</div>';
        }
        if ($date) {
            $html .= '<div style="font-size: 10px; color: #cbd5e1; margin-top: 2px; white-space: nowrap;"><i class="fa fa-clock-o mr-1 text-white-50"></i>' . e($date) . '</div>';
        }
        $html .= '</div>';

        return $html;
    }

    public function formatAuthorityColumn($row, string $type): string
    {
        return self::formatAuthorityHtml($row, $type);
    }

    /**
     * Determine all eligible LeaveType models for a given employee based on:
     * 1. Category (employee_type_id: Teaching / Non-Teaching)
     * 2. Nature of Employment (status_id / status_title: Temporary, Permanent, etc.)
     * 3. Gender ('All' or employee's gender)
     */
    public static function getEligibleLeaveTypesForEmployee($employee)
    {
        if (is_numeric($employee)) {
            $employee = \App\Models\Employee::find($employee);
        }

        if (!$employee) {
            return collect();
        }

        $employeeTypeId = $employee->employee_type_id ?? null;
        $statusId = $employee->status_id ?? null;
        $gender = $employee->gender ?? null;

        // Resolve status title
        $statusTitle = '';
        if (!empty($employee->status_title)) {
            $statusTitle = strtolower(trim($employee->status_title));
        } elseif (!empty($employee->nature_of_employment_name)) {
            $statusTitle = strtolower(trim($employee->nature_of_employment_name));
        } elseif (!empty($statusId)) {
            $st = \App\Models\status::find($statusId);
            $statusTitle = $st ? strtolower(trim($st->status_title)) : '';
        }

        $allLeaveTypes = \App\Models\LeaveType::all();
        $statuses = \App\Models\status::all()->keyBy('id');

        return $allLeaveTypes->filter(function ($lt) use ($employeeTypeId, $statusId, $gender, $statusTitle, $statuses) {
            // 1. Employee Category check (employee_type_id)
            if (!empty($lt->employee_type_id) && !empty($employeeTypeId) && (int)$lt->employee_type_id !== (int)$employeeTypeId) {
                return false;
            }

            // 2. Nature of employment check
            if (!empty($lt->nature_of_employment)) {
                $ltNoe = trim((string)$lt->nature_of_employment);
                $directMatch = (!empty($statusId) && $ltNoe === (string)$statusId);

                $ltStatusTitle = '';
                if (is_numeric($ltNoe) && $statuses->has((int)$ltNoe)) {
                    $ltStatusTitle = strtolower(trim($statuses->get((int)$ltNoe)->status_title));
                } else {
                    $ltStatusTitle = strtolower($ltNoe);
                }

                $titleMatch = (!empty($statusTitle) && !empty($ltStatusTitle) && $statusTitle === $ltStatusTitle);

                if (!$directMatch && !$titleMatch) {
                    return false;
                }
            }

            // 3. Gender check
            if (!empty($lt->gender) && strcasecmp(trim($lt->gender), 'all') !== 0) {
                if (empty($gender) || strcasecmp(trim($lt->gender), trim($gender)) !== 0) {
                    return false;
                }
            }

            return true;
        })->values();
    }

    /**
     * Check if a specific leave type is eligible for the given employee.
     */
    public static function isLeaveTypeEligibleForEmployee($leaveType, $employee): bool
    {
        $eligible = self::getEligibleLeaveTypesForEmployee($employee);
        $ltId = is_object($leaveType) ? ($leaveType->id ?? null) : (int)$leaveType;
        return $eligible->contains('id', $ltId);
    }

    /**
     * Returns start and end dates for the annual leave session (1st June to 31st May).
     * If date is on or after June 1 of year Y, session is Y-06-01 to (Y+1)-05-31.
     * If date is before June 1 of year Y, session is (Y-1)-06-01 to Y-05-31.
     */
    public static function getLeaveSessionDates($referenceDate = null): array
    {
        $date = $referenceDate ? Carbon::parse($referenceDate) : Carbon::now();
        if ($date->month >= 6) {
            $start = Carbon::create($date->year, 6, 1, 0, 0, 0);
            $end   = Carbon::create($date->year + 1, 5, 31, 23, 59, 59);
            $sessionYear = $date->year . '-' . ($date->year + 1);
        } else {
            $start = Carbon::create($date->year - 1, 6, 1, 0, 0, 0);
            $end   = Carbon::create($date->year, 5, 31, 23, 59, 59);
            $sessionYear = ($date->year - 1) . '-' . $date->year;
        }
        return [
            'start'        => $start,
            'end'          => $end,
            'session_year' => $sessionYear,
        ];
    }

    /**
     * Returns start and end dates for the previous annual leave session (1st June to 31st May).
     */
    public static function getPreviousLeaveSessionDates($referenceDate = null): array
    {
        $current = self::getLeaveSessionDates($referenceDate);
        $prevStart = $current['start']->copy()->subYear();
        $prevEnd   = $current['start']->copy()->subSecond();
        $prevSessionYear = $prevStart->year . '-' . ($prevStart->year + 1);

        return [
            'start'        => $prevStart,
            'end'          => $prevEnd,
            'session_year' => $prevSessionYear,
        ];
    }

    /**
     * Calculates carried forward leave days for an employee and leave type.
     * Only applies if carry_forward == 'Yes' or '1'.
     * Looks at unused leaves from the previous session (1 June to 31 May).
     */
    public static function calculateEmployeeCarryForwardDays($employee, $leaveTypeModel): int
    {
        if (!$employee || !$leaveTypeModel) {
            return 0;
        }

        $cf = strtolower(trim($leaveTypeModel->carry_forward ?? ''));
        $isCarryForward = ($cf === 'yes' || $cf === '1');
        if (!$isCarryForward) {
            return 0;
        }

        $baseAllocated = (int)($leaveTypeModel->allocated_day ?? 0);
        if ($baseAllocated <= 0) {
            return 0;
        }

        $emp = is_numeric($employee) ? \App\Models\Employee::find($employee) : $employee;
        if (!$emp) {
            return 0;
        }

        $prevSession = self::getPreviousLeaveSessionDates();

        // If employee joined after previous session ended, they were not employed in that session
        if (!empty($emp->joining_date)) {
            try {
                $joiningDate = Carbon::parse($emp->joining_date);
                if ($joiningDate->gt($prevSession['end'])) {
                    return 0;
                }
            } catch (\Exception $e) {
                // Ignore parse errors
            }
        }

        // Count approved leaves in previous session (1st June to 31st May)
        $prevApproved = (int)DB::table('leaves')
            ->where('employee_id', $emp->id)
            ->where('leave_type_id', $leaveTypeModel->id)
            ->where(function ($q) {
                $q->where(function ($sub) {
                    $sub->whereRaw("LOWER(TRIM(COALESCE(status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(vc_Approval_status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(registrar_Approval_status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(dean_Approval_status, ''))) = 'approved'");
                })
                ->whereNotIn(DB::raw("LOWER(TRIM(COALESCE(status, '')))"), ['cancelled', 'rejected']);
            })
            ->whereBetween('start_date', [$prevSession['start']->format('Y-m-d'), $prevSession['end']->format('Y-m-d')])
            ->sum('total_days');

        $unused = max(0, $baseAllocated - $prevApproved);
        return $unused;
    }

    /**
     * Synchronizes and calculates the exact Rest (remaining) leave days for an employee,
     * deducting all approved leaves in the current session (1st June to 31st May) from allocated days.
     * For leave types with carry_forward enabled, adds unused leaves from previous session.
     * Retains ONLY the leave types eligible for the employee's category and nature of employment.
     */
    public static function syncEmployeeRemainingLeaves($employee_id = null): void
    {
        $query = \App\Models\EmployeeLeaveTypeDetail::query();
        if ($employee_id) {
            $query->where('employee_id', $employee_id);
        }

        $details = $query->get();
        $currentSession = self::getLeaveSessionDates();

        // If a specific employee has no record yet, create one
        if ($employee_id && $details->isEmpty()) {
            $emp = \App\Models\Employee::find($employee_id);
            if ($emp) {
                $eligibleLeaves = self::getEligibleLeaveTypesForEmployee($emp);
                $list = [];
                foreach ($eligibleLeaves as $ltModel) {
                    $baseAllocated = (int)($ltModel->allocated_day ?? 0);
                    $cfDays = self::calculateEmployeeCarryForwardDays($emp, $ltModel);
                    $totalAllocated = $baseAllocated + $cfDays;
                    $isCarryForward = strtolower(trim($ltModel->carry_forward ?? '')) === 'yes' || ($ltModel->carry_forward ?? '') == '1';

                    $approvedDays = (int)DB::table('leaves')
                        ->where('employee_id', $emp->id)
                        ->where('leave_type_id', $ltModel->id)
                        ->where(function ($q) {
                            $q->where(function ($sub) {
                                $sub->whereRaw("LOWER(TRIM(COALESCE(status, ''))) = 'approved'")
                                    ->orWhereRaw("LOWER(TRIM(COALESCE(vc_Approval_status, ''))) = 'approved'")
                                    ->orWhereRaw("LOWER(TRIM(COALESCE(registrar_Approval_status, ''))) = 'approved'")
                                    ->orWhereRaw("LOWER(TRIM(COALESCE(dean_Approval_status, ''))) = 'approved'");
                            })
                            ->whereNotIn(DB::raw("LOWER(TRIM(COALESCE(status, '')))"), ['cancelled', 'rejected']);
                        })
                        ->where(function ($sessionQ) use ($currentSession) {
                            $sessionQ->whereBetween('start_date', [
                                $currentSession['start']->format('Y-m-d'),
                                $currentSession['end']->format('Y-m-d')
                            ])
                            ->orWhereNull('start_date');
                        })
                        ->sum('total_days');

                    $restDays = max(0, $totalAllocated - $approvedDays);
                    $list[] = [
                        'leave_type_id'           => $ltModel->id,
                        'leave_category'          => $ltModel->leave_category,
                        'leave_type'              => $ltModel->leave_type,
                        'short_name'              => $ltModel->short_name,
                        'base_allocated'          => $baseAllocated,
                        'carried_forward'         => $cfDays,
                        'allocated_day'           => $totalAllocated,
                        'remaining_allocated_day' => $restDays,
                        'approved_days'           => $approvedDays,
                        'taken_day'               => $approvedDays,
                        'rest_days'               => $restDays,
                        'carry_forward'           => $isCarryForward ? 'Yes' : 'No',
                        'paid'                    => $ltModel->paid,
                        'holiday_deduction'       => $ltModel->holiday_deduction,
                        'weekoff_deduction'       => $ltModel->weekoff_deduction,
                        'applicable_for_pwd'      => $ltModel->applicable_for_pwd,
                        'joining_documents'       => $ltModel->joining_documents,
                    ];
                }

                \App\Models\EmployeeLeaveTypeDetail::create([
                    'employee_id'       => $emp->id,
                    'leave_type_detail' => serialize($list),
                ]);
                return;
            }
        }

        foreach ($details as $detail) {
            $emp = \App\Models\Employee::find($detail->employee_id);
            if (!$emp) {
                continue;
            }

            $eligibleLeaveTypes = self::getEligibleLeaveTypesForEmployee($emp)->keyBy('id');
            $eligibleIds = $eligibleLeaveTypes->keys()->map(fn($k) => (int)$k)->toArray();

            $unserialized = !empty($detail->leave_type_detail) ? (@unserialize($detail->leave_type_detail) ?: []) : [];
            if (!is_array($unserialized)) {
                $unserialized = [];
            }

            // Filter out leaves that are NOT eligible for this employee
            $filteredList = [];
            foreach ($unserialized as $item) {
                $ltId = (int)($item['leave_type_id'] ?? 0);
                if ($ltId && in_array($ltId, $eligibleIds, true)) {
                    $filteredList[$ltId] = $item;
                }
            }

            // Add any eligible leaves that were missing
            foreach ($eligibleLeaveTypes as $ltId => $ltModel) {
                if (!isset($filteredList[$ltId])) {
                    $baseAllocated = (int)($ltModel->allocated_day ?? 0);
                    $cfDays = self::calculateEmployeeCarryForwardDays($emp, $ltModel);
                    $totalAllocated = $baseAllocated + $cfDays;
                    $isCarryForward = strtolower(trim($ltModel->carry_forward ?? '')) === 'yes' || ($ltModel->carry_forward ?? '') == '1';

                    $filteredList[$ltId] = [
                        'leave_type_id'           => $ltModel->id,
                        'leave_category'          => $ltModel->leave_category,
                        'leave_type'              => $ltModel->leave_type,
                        'short_name'              => $ltModel->short_name,
                        'base_allocated'          => $baseAllocated,
                        'carried_forward'         => $cfDays,
                        'allocated_day'           => $totalAllocated,
                        'paid'                    => $ltModel->paid,
                        'holiday_deduction'       => $ltModel->holiday_deduction,
                        'weekoff_deduction'       => $ltModel->weekoff_deduction,
                        'applicable_for_pwd'      => $ltModel->applicable_for_pwd,
                        'joining_documents'       => $ltModel->joining_documents,
                        'remaining_allocated_day' => $totalAllocated,
                        'approved_days'           => 0,
                        'rest_days'               => $totalAllocated,
                        'taken_day'               => 0,
                        'carry_forward'           => $isCarryForward ? 'Yes' : 'No',
                    ];
                }
            }

            // Recalculate remaining/approved/rest days and carry-forwards for each eligible leave
            $finalList = [];
            foreach ($filteredList as $ltId => $item) {
                $ltModel = $eligibleLeaveTypes->get($ltId);
                $baseAllocated = $ltModel ? (int)($ltModel->allocated_day ?? 0) : (int)($item['base_allocated'] ?? $item['allocated_day'] ?? 0);
                $cfDays = $ltModel ? self::calculateEmployeeCarryForwardDays($emp, $ltModel) : 0;
                $totalAllocated = $baseAllocated + $cfDays;
                $isCarryForward = $ltModel && (strtolower(trim($ltModel->carry_forward ?? '')) === 'yes' || ($ltModel->carry_forward ?? '') == '1');

                $item['base_allocated']  = $baseAllocated;
                $item['carried_forward'] = $cfDays;
                $item['allocated_day']   = $totalAllocated;
                $item['carry_forward']   = $isCarryForward ? 'Yes' : 'No';

                if ($ltModel) {
                    $item['leave_type'] = $ltModel->leave_type;
                    $item['short_name'] = $ltModel->short_name;
                }

                $approvedDays = (int)DB::table('leaves')
                    ->where('employee_id', $detail->employee_id)
                    ->where('leave_type_id', $ltId)
                    ->where(function ($q) {
                        $q->where(function ($sub) {
                            $sub->whereRaw("LOWER(TRIM(COALESCE(status, ''))) = 'approved'")
                                ->orWhereRaw("LOWER(TRIM(COALESCE(vc_Approval_status, ''))) = 'approved'")
                                ->orWhereRaw("LOWER(TRIM(COALESCE(registrar_Approval_status, ''))) = 'approved'")
                                ->orWhereRaw("LOWER(TRIM(COALESCE(dean_Approval_status, ''))) = 'approved'");
                        })
                        ->whereNotIn(DB::raw("LOWER(TRIM(COALESCE(status, '')))"), ['cancelled', 'rejected']);
                    })
                    ->where(function ($sessionQ) use ($currentSession) {
                        $sessionQ->whereBetween('start_date', [
                            $currentSession['start']->format('Y-m-d'),
                            $currentSession['end']->format('Y-m-d')
                        ])
                        ->orWhereNull('start_date');
                    })
                    ->sum('total_days');

                $restDays = max(0, $totalAllocated - $approvedDays);
                $item['remaining_allocated_day'] = $restDays;
                $item['approved_days']           = $approvedDays;
                $item['taken_day']               = $approvedDays;
                $item['rest_days']               = $restDays;

                $finalList[] = $item;
            }

            $detail->leave_type_detail = serialize($finalList);
            $detail->save();
        }
    }

    /**
     * Get Rest (remaining) leave days for a specific employee and leave type in the current June-to-May session.
     * Includes base allocated, carried forward days, and total allocated days.
     */
    public static function getEmployeeLeaveRestDays($employee_id, $leave_type_id): array
    {
        if (!$employee_id || !$leave_type_id) {
            return [
                'base_allocated'   => 0,
                'carried_forward'  => 0,
                'allocated_days'   => 0,
                'approved_days'    => 0,
                'rest_days'        => 0,
                'is_carry_forward' => false,
            ];
        }

        $emp = \App\Models\Employee::find($employee_id);
        if (!$emp || !self::isLeaveTypeEligibleForEmployee($leave_type_id, $emp)) {
            return [
                'base_allocated'   => 0,
                'carried_forward'  => 0,
                'allocated_days'   => 0,
                'approved_days'    => 0,
                'rest_days'        => 0,
                'is_carry_forward' => false,
            ];
        }

        self::syncEmployeeRemainingLeaves($employee_id);

        $lt = \App\Models\LeaveType::find($leave_type_id);
        $baseAllocated = $lt ? (int)($lt->allocated_day ?? 0) : 0;
        $cfDays = $lt ? self::calculateEmployeeCarryForwardDays($emp, $lt) : 0;
        $isCarryForward = $lt && (strtolower(trim($lt->carry_forward ?? '')) === 'yes' || ($lt->carry_forward ?? '') == '1');
        $allocatedDays = $baseAllocated + $cfDays;

        $detail = \App\Models\EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
        if ($detail && !empty($detail->leave_type_detail)) {
            $unserialized = @unserialize($detail->leave_type_detail);
            if (is_array($unserialized)) {
                foreach ($unserialized as $item) {
                    if (isset($item['leave_type_id']) && $item['leave_type_id'] == $leave_type_id) {
                        $allocatedDays = (int)($item['allocated_day'] ?? $allocatedDays);
                        $baseAllocated = (int)($item['base_allocated'] ?? $baseAllocated);
                        $cfDays = (int)($item['carried_forward'] ?? $cfDays);
                        break;
                    }
                }
            }
        }

        $currentSession = self::getLeaveSessionDates();
        $approvedDays = (int)DB::table('leaves')
            ->where('employee_id', $employee_id)
            ->where('leave_type_id', $leave_type_id)
            ->where(function ($q) {
                $q->where(function ($sub) {
                    $sub->whereRaw("LOWER(TRIM(COALESCE(status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(vc_Approval_status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(registrar_Approval_status, ''))) = 'approved'")
                        ->orWhereRaw("LOWER(TRIM(COALESCE(dean_Approval_status, ''))) = 'approved'");
                })
                ->whereNotIn(DB::raw("LOWER(TRIM(COALESCE(status, '')))"), ['cancelled', 'rejected']);
            })
            ->where(function ($sessionQ) use ($currentSession) {
                $sessionQ->whereBetween('start_date', [
                    $currentSession['start']->format('Y-m-d'),
                    $currentSession['end']->format('Y-m-d')
                ])
                ->orWhereNull('start_date');
            })
            ->sum('total_days');

        $restDays = max(0, $allocatedDays - $approvedDays);

        return [
            'base_allocated'   => $baseAllocated,
            'carried_forward'  => $cfDays,
            'allocated_days'   => $allocatedDays,
            'approved_days'    => $approvedDays,
            'rest_days'        => $restDays,
            'is_carry_forward' => $isCarryForward,
        ];
    }

    /**
     * Retrieves or calculates year-wise remaining leave history for an employee.
     * If $year is provided, returns data for that year. If null, returns for all relevant years.
     */
    public static function getEmployeeYearlyLeaveHistory($employee_id, $year = null): array
    {
        if (!$employee_id) {
            return [];
        }

        self::syncEmployeeRemainingLeaves($employee_id);

        // Resolve years
        if (!empty($year)) {
            $years = [(int)$year];
        } else {
            $years = DB::table('leaves')
                ->where('employee_id', $employee_id)
                ->whereNotNull('start_date')
                ->selectRaw('YEAR(start_date) as yr')
                ->distinct()
                ->pluck('yr')
                ->filter()
                ->map(fn($y) => (int)$y)
                ->toArray();

            $currentYear = (int)date('Y');
            if (!in_array($currentYear, $years)) {
                $years[] = $currentYear;
            }
            rsort($years);
        }

        // Get employee allocated leave types (only eligible ones)
        $allocatedLeaveTypes = [];
        $detail = \App\Models\EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
        if ($detail && !empty($detail->leave_type_detail)) {
            $unserialized = @unserialize($detail->leave_type_detail);
            if (is_array($unserialized)) {
                $allocatedLeaveTypes = $unserialized;
            }
        }

        if (empty($allocatedLeaveTypes)) {
            $emp = DB::table('employees')->where('id', $employee_id)->first();
            if ($emp) {
                $leaveTypes = self::getEligibleLeaveTypesForEmployee($emp);
                foreach ($leaveTypes as $lt) {
                    $allocatedLeaveTypes[] = [
                        'leave_type_id'           => $lt->id,
                        'leave_type'              => $lt->leave_type,
                        'allocated_day'           => (int)($lt->allocated_day ?? 0),
                        'remaining_allocated_day' => (int)($lt->allocated_day ?? 0),
                    ];
                }
            }
        }

        $yearlyResults = [];

        foreach ($years as $y) {
            $approvedLeaves = DB::table('leaves')
                ->where('employee_id', $employee_id)
                ->where(function ($q) {
                    $q->where(function ($sub) {
                        $sub->whereRaw("LOWER(TRIM(COALESCE(status, ''))) = 'approved'")
                            ->orWhereRaw("LOWER(TRIM(COALESCE(vc_Approval_status, ''))) = 'approved'")
                            ->orWhereRaw("LOWER(TRIM(COALESCE(registrar_Approval_status, ''))) = 'approved'")
                            ->orWhereRaw("LOWER(TRIM(COALESCE(dean_Approval_status, ''))) = 'approved'");
                    })
                    ->whereNotIn(DB::raw("LOWER(TRIM(COALESCE(status, '')))"), ['cancelled', 'rejected']);
                })
                ->whereYear('start_date', $y)
                ->select('leave_type_id', DB::raw('SUM(total_days) as total_approved'))
                ->groupBy('leave_type_id')
                ->pluck('total_approved', 'leave_type_id')
                ->toArray();

            $historyItems = [];
            foreach ($allocatedLeaveTypes as $item) {
                $ltId = $item['leave_type_id'] ?? null;
                if (!$ltId) {
                    continue;
                }
                $allocated = (int)($item['allocated_day'] ?? 0);
                $approved  = (int)($approvedLeaves[$ltId] ?? 0);
                $rest      = max(0, $allocated - $approved);

                $leaveRow = [
                    'year'                    => $y,
                    'leave_type_id'           => $ltId,
                    'leave_type'              => $item['leave_type'] ?? '',
                    'allocated_day'           => $allocated,
                    'approved_days'           => $approved,
                    'remaining_allocated_day' => $rest,
                    'rest_days'               => $rest,
                ];

                $yearlyResults[] = $leaveRow;
                $historyItems[] = $leaveRow;
            }

            if (!empty($historyItems)) {
                try {
                    \App\Models\EmployeeLeaveHistory::updateOrCreate(
                        ['employee_id' => $employee_id, 'year' => $y],
                        ['leave_type_detail' => serialize($historyItems)]
                    );
                } catch (\Exception $e) {
                    // Ignore DB exception if any
                }
            }
        }

        return $yearlyResults;
    }
}
