<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\department;
use App\Models\designation;
use App\Models\Employee;
use App\Models\leave;
use App\Models\LeaveType;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;

//Notification
use App\Notifications\EmployeeLeaveNotification; //Mail
use App\Notifications\LeaveNotification; //Database
use App\Notifications\LeaveNotificationToAdmin; //Database
use App\Models\User;
use App\Models\EmployeeLeaveTypeDetail;
use App\Traits\LeaveFormatTrait;
use Carbon\Carbon;
use DateTime;
use Exception;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class LeaveController extends Controller
{
    use LeaveFormatTrait;

    public function index(Request $request)
    {
        return $this->getLeaveData($request, 'pending');
        }

    public function pendingLeaves(Request $request)
    {
        return $this->getLeaveData($request, 'pending');
        }

    public function approved(Request $request)
    {
        return $this->getLeaveData($request, 'approved');
        }

    public function approvedLeaves(Request $request)
    {
        return $this->getLeaveData($request, 'approved');
        }

    public function rejected(Request $request)
    {
        return $this->getLeaveData($request, 'rejected');
        }

    public function rejectedLeaves(Request $request)
    {
        return $this->getLeaveData($request, 'rejected');
        }

    public function getLeaveData(Request $request, $pageType = 'pending')
    {
        $logged_user = auth()->user();
        $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

        $login_employee = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->where(function ($q) use ($logged_user) {
                $q->where('employees.id', $logged_user->id);
                if (!empty($logged_user->email)) {
                    $q->orWhere('employees.email', $logged_user->email);
                    }
                if (!empty($logged_user->contact_no)) {
                    $q->orWhere('employees.contact_no', $logged_user->contact_no);
                    }
                if (!empty($logged_user->username)) {
                    $q->orWhere('employees.staff_id', $logged_user->username);
                    }
                })
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name'
            )
            ->first();

        $employees = $isAdmin ? Employee::with('college', 'department', 'designation')->where('is_active', 1)->get() : collect();

        if ($login_employee) {
            $college = College::select('id', 'name')->where('id', $login_employee->college_id)->first() ?? (object)['id' => $login_employee->college_id ?? null, 'name' => $login_employee->college_name ?? ''];
            $department = department::select('id', 'department_name')->where('id', $login_employee->department_id)->first() ?? (object)['id' => $login_employee->department_id ?? null, 'department_name' => $login_employee->department_name ?? ''];
            $designation = designation::select('id', 'designation_name')->where('id', $login_employee->designation_id)->first() ?? (object)['id' => $login_employee->designation_id ?? null, 'designation_name' => $login_employee->designation_name ?? ''];
            $employee_category = DB::table('employee_types')->where('id', $login_employee->employee_type_id)->first() ?? (object)['id' => $login_employee->employee_type_id ?? null, 'name' => $login_employee->employee_category_name ?? ''];
            $nature_of_employment = DB::table('statuses')->where('id', $login_employee->status_id)->first() ?? (object)['id' => $login_employee->status_id ?? null, 'status_title' => $login_employee->nature_of_employment_name ?? ''];
            $employee_full_name = trim(($login_employee->prefix_name ?? '') . ' ' . ($login_employee->first_name ?? '') . ' ' . ($login_employee->last_name ?? ''));

            $leave_types = \App\Traits\LeaveFormatTrait::getEligibleLeaveTypesForEmployee($login_employee);
            } else {
            $college = College::select('id', 'name')->where('id', $logged_user->college_id ?? 0)->first() ?? College::select('id', 'name')->first();
            $department = department::select('id', 'department_name')->first();
            $designation = designation::select('id', 'designation_name')->first();
            $employee_category = DB::table('employee_types')->first();
            $nature_of_employment = DB::table('statuses')->first();
            $employee_full_name = trim(($logged_user->first_name ?? '') . ' ' . ($logged_user->last_name ?? '')) ?: ($logged_user->username ?? '');
            $leave_types = collect();
            }

        // Query leaves
        $query = DB::table('leaves')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('departments', function ($join) {
                $join->on('leaves.department_id', '=', 'departments.id')
                     ->orOn('employees.department_id', '=', 'departments.id');
                })
            ->leftJoin('employees as hod_emp', 'leaves.I_Approved_by', '=', 'hod_emp.id')
            ->leftJoin('name_prefixes as hod_prefix', 'hod_emp.prefix_id', '=', 'hod_prefix.id')
            ->leftJoin('employees as reg_emp', 'leaves.II_Approved_by', '=', 'reg_emp.id')
            ->leftJoin('name_prefixes as reg_prefix', 'reg_emp.prefix_id', '=', 'reg_prefix.id')
            ->leftJoin('employees as vc_emp', 'leaves.III_Approved_by', '=', 'vc_emp.id')
            ->leftJoin('name_prefixes as vc_prefix', 'vc_emp.prefix_id', '=', 'vc_prefix.id')
            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'departments.department_name',
                DB::raw("TRIM(CONCAT(COALESCE(hod_prefix.prefix_name, ''), ' ', COALESCE(hod_emp.first_name, ''), ' ', COALESCE(hod_emp.last_name, ''))) as hod_name"),
                DB::raw("TRIM(CONCAT(COALESCE(reg_prefix.prefix_name, ''), ' ', COALESCE(reg_emp.first_name, ''), ' ', COALESCE(reg_emp.last_name, ''))) as reg_name"),
                DB::raw("TRIM(CONCAT(COALESCE(vc_prefix.prefix_name, ''), ' ', COALESCE(vc_emp.first_name, ''), ' ', COALESCE(vc_emp.last_name, ''))) as vc_name")
            );

        if (!$isAdmin) {
            // Strictly fetch ONLY this logged-in employee's leaves
            $empIds = [];
            if ($login_employee && !empty($login_employee->id)) {
                $empIds[] = $login_employee->id;
                }
            if (!empty($logged_user->id)) {
                $empIds[] = $logged_user->id;
                }
            $empIds = array_unique($empIds);

            $query->whereIn('leaves.employee_id', $empIds);
            }

        if ($pageType === 'approved') {
            $query->where(function ($q) {
                $q->whereRaw('LOWER(leaves.status) = ?', ['approved'])
                  ->orWhereRaw('LOWER(leaves.III_Approval_status) = ?', ['approved']);
                });
            } elseif ($pageType === 'rejected') {
            $query->where(function ($q) {
                $q->whereRaw('LOWER(leaves.status) = ?', ['rejected'])
                  ->orWhereRaw('LOWER(leaves.I_Approval_status) = ?', ['rejected'])
                  ->orWhereRaw('LOWER(leaves.II_Approval_status) = ?', ['rejected'])
                  ->orWhereRaw('LOWER(leaves.III_Approval_status) = ?', ['rejected']);
                });
            } else {
            // Pending / Apply Leave: show leaves that are still pending / in-progress
            $query->where(function ($q) {
                $q->whereRaw('LOWER(leaves.status) = ?', ['pending'])
                  ->orWhere(function ($sub) {
                      $sub->whereRaw('LOWER(leaves.status) NOT IN (?, ?)', ['approved', 'rejected'])
                          ->whereRaw('COALESCE(LOWER(leaves.III_Approval_status), "") NOT IN (?, ?)', ['approved', 'rejected']);
                      });
                })->where(function ($q) {
                $q->whereNull('leaves.III_Approval_status')
                  ->orWhereRaw('LOWER(leaves.III_Approval_status) NOT IN (?, ?)', ['approved', 'rejected']);
                })->where(function ($q) {
                $q->whereNull('leaves.I_Approval_status')
                  ->orWhereRaw('LOWER(leaves.I_Approval_status) != ?', ['rejected']);
                })->where(function ($q) {
                $q->whereNull('leaves.II_Approval_status')
                  ->orWhereRaw('LOWER(leaves.II_Approval_status) != ?', ['rejected']);
                });
            }

        $leave = $query->orderBy('leaves.id', 'DESC')->get();

        if (request()->ajax()) {
            return datatables()->of($leave)
                ->setRowId(function ($row) {
                    return $row->id;
                    })
                ->addColumn('leave_type', function ($row) {
                    return $row->leave_type ?? 'N/A';
                    })
                ->addColumn('department', function ($row) {
                    return $row->department_name ?? 'N/A';
                    })
                ->addColumn('employee', function ($row) {
                    return trim(($row->first_name ?? '') . ' ' . ($row->last_name ?? '')) ?: ($row->employee_id ?? 'N/A');
                    })
                ->editColumn('created_at', function ($row) {
                    if (empty($row->created_at)) return '';
                    try {
                        return Carbon::parse($row->created_at)->format('d-m-Y H:i:s');
                        } catch (\Exception $e) {
                        return (string)$row->created_at;
                        }
                    })
                ->addColumn('hod_status', function ($row) {
                    return $this->formatAuthorityColumn($row, 'hod');
                    })
                ->addColumn('reg_status', function ($row) {
                    return $this->formatAuthorityColumn($row, 'reg');
                    })
                ->addColumn('vc_status', function ($row) {
                    return $this->formatAuthorityColumn($row, 'vc');
                    })
                ->addColumn('action', function ($data) use ($logged_user) {
                    $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);
                    $st = strtolower(trim($data->status ?? ''));
                    $iSt = strtolower(trim($data->I_Approval_status ?? ''));
                    $iiSt = strtolower(trim($data->II_Approval_status ?? ''));
                    $iiiSt = strtolower(trim($data->III_Approval_status ?? ''));

                    $isApproved = ($st === 'approved' || $iiiSt === 'approved');

                    if ($st === 'cancelled') {
                        return '<span class="badge badge-secondary p-2" style="font-size: 12px; font-weight: 600;"><i class="fa fa-ban mr-1"></i> Cancelled</span>';
                        }

                    if ($isApproved) {
                        $cancStatus = strtolower(trim($data->cancellation_status ?? ''));
                        $btnHtml = '<div class="d-flex align-items-center flex-wrap" style="gap: 5px;">';

                        if ($cancStatus === 'pending') {
                            $btnHtml .= '<span class="badge badge-warning text-dark p-2 font-weight-bold shadow-sm" style="font-size: 11px;"><i class="fa fa-clock-o mr-1"></i> Cancellation Pending</span>';
                            if (!empty($data->cancellation_document)) {
                                $docUrl = asset('uploads/cancellation_documents/' . $data->cancellation_document);
                                $btnHtml .= '<a href="' . $docUrl . '" target="_blank" class="btn btn-info btn-xs text-white" title="View Cancellation Document (PDF)"><i class="fa fa-file-pdf-o mr-1"></i> PDF</a>';
                                }
                            if ($isAdmin) {
                                $btnHtml .= '<button type="button" class="btn btn-success btn-xs approve_cancel_direct_btn" data-id="' . $data->id . '" title="Approve Cancellation"><i class="fa fa-check"></i></button>';
                                $btnHtml .= '<button type="button" class="btn btn-secondary btn-xs reject_cancel_direct_btn" data-id="' . $data->id . '" title="Reject Cancellation"><i class="fa fa-times"></i></button>';
                                }
                            } elseif ($cancStatus === 'rejected') {
                            $btnHtml .= '<span class="badge badge-danger text-white p-2 font-weight-bold shadow-sm" style="font-size: 11px;"><i class="fa fa-times-circle mr-1"></i> Cancellation Rejected</span>';
                            $btnHtml .= '<button type="button" class="btn btn-danger btn-xs cancel_leave_btn" data-id="' . $data->id . '" data-type="' . htmlspecialchars($data->leave_type ?? 'Leave') . '" data-dates="' . htmlspecialchars(($data->start_date ?? '') . ' to ' . ($data->end_date ?? '')) . '" data-start="' . htmlspecialchars($data->start_date ?? '') . '" data-end="' . htmlspecialchars($data->end_date ?? '') . '" data-days="' . htmlspecialchars($data->total_days ?? '0') . '" title="Re-apply Cancellation"><i class="fa fa-ban mr-1"></i> Cancel Leave</button>';
                            } else {
                            $btnHtml .= '<span class="badge badge-success bg-success text-white p-2" style="font-size: 12px; font-weight: 600;"><i class="fa fa-check-circle mr-1"></i> Approved</span>';
                            $btnHtml .= '<button type="button" class="btn btn-danger btn-sm cancel_leave_btn shadow-sm" data-id="' . $data->id . '" data-type="' . htmlspecialchars($data->leave_type ?? 'Leave') . '" data-dates="' . htmlspecialchars(($data->start_date ?? '') . ' to ' . ($data->end_date ?? '')) . '" data-start="' . htmlspecialchars($data->start_date ?? '') . '" data-end="' . htmlspecialchars($data->end_date ?? '') . '" data-days="' . htmlspecialchars($data->total_days ?? '0') . '" title="Cancel this Leave"><i class="fa fa-ban mr-1"></i> Cancel Leave</button>';
                            }

                        $btnHtml .= '</div>';
                        return $btnHtml;
                        }

                    $button = '<button type="button" name="show" id="' . $data->id . '" class="show_new btn btn-success btn-sm"><i class="dripicons-preview"></i></button>';
                    $button .= '&nbsp;&nbsp;';

                    $isForwarded = ($st === 'forwarded' || $iSt === 'forwarded' || $iiSt === 'forwarded' || $iiiSt === 'forwarded');
                    $isRejected = ($st === 'rejected' || $iSt === 'rejected' || $iiSt === 'rejected' || $iiiSt === 'rejected');

                    $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

                    $canEdit = false;
                    $canDelete = false;

                    if ($isAdmin) {
                        $canEdit = true;
                        $canDelete = true;
                        } else {
                        // If forwarded by HOD, employee CANNOT edit and CANNOT delete
                        // If rejected, employee can edit to re-apply
                        if ($isRejected) {
                            $canEdit = true;
                            } elseif (!$isForwarded) {
                            $canEdit = true;
                            $canDelete = true;
                            }
                        }

                    if ($isAdmin) {
                        $button .= '<button type="button" name="forward" id="' . $data->id . '" class="forward_leave_btn btn btn-warning btn-sm text-white" title="Forward Leave"><i class="fa fa-share"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                        }

                    if ($canEdit) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm" title="Edit & Re-apply"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                        }
                    if ($canDelete) {
                        $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                        }

                    return $button;
                    })
                ->rawColumns(['action', 'hod_status', 'reg_status', 'vc_status'])
                ->make(true);
            }

        $forwardEmployees = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'employees.email',
                'employees.contact_no',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name'
            )
            ->where('employees.is_active', 1)
            ->orderBy('employees.first_name')
            ->get();

        $approved_leaves_count = 0;
        $targetEmpId = $login_employee ? $login_employee->id : ($logged_user ? $logged_user->id : 0);
        if ($targetEmpId) {
            $approved_leaves_count = DB::table('leaves')
                ->where('employee_id', $targetEmpId)
                ->where(function ($q) {
                    $q->whereRaw('LOWER(status) = ?', ['approved'])
                      ->orWhereRaw('LOWER(III_Approval_status) = ?', ['approved']);
                    })
                ->whereYear('start_date', now()->year)
                ->count();
            }

        $all_departments = department::select('id', 'department_name')->get();
        return view('timesheet.leave.index', compact('college', 'leave_types', 'login_employee', 'department', 'designation', 'employee_category', 'nature_of_employment', 'employees', 'forwardEmployees', 'all_departments', 'employee_full_name', 'approved_leaves_count', 'pageType'));
        }

    protected function formatAuthorityColumn($row, string $type): string
    {
        return $this->formatAuthorityHtml($row, $type);
        }

    /**
     * Employee submits cancellation request for an approved leave with required PDF document.
     */
    public function requestCancellation(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'leave_id'              => 'required',
            'cancellation_document' => 'nullable|file|max:20480',
            'cancellation_reason'   => 'nullable|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
            }

        $loggedUser = auth()->user();
        if (!$loggedUser) {
            return response()->json(['error' => __('You are not authorized.')], 403);
            }

        $leave = Leave::with(['employee', 'LeaveType'])->find($request->leave_id);
        if (!$leave) {
            return response()->json(['error' => __('Leave record not found.')], 404);
            }

        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);
        $loginEmployee = DB::table('employees')->where('id', $loggedUser->id)->first();
        if (!$loginEmployee && !empty($loggedUser->username)) {
            $loginEmployee = DB::table('employees')->where('staff_id', $loggedUser->username)->first();
            }
        $empId = $loginEmployee ? $loginEmployee->id : $loggedUser->id;

        // Check if already cancelled
        if (strtolower(trim($leave->status ?? '')) === 'cancelled' || strtolower(trim($leave->cancellation_status ?? '')) === 'approved') {
            return response()->json(['error' => __('This leave is already cancelled.')], 422);
            }

        // Handle optional file upload safely
        $fileName = null;
        if ($request->hasFile('cancellation_document')) {
            try {
                $file = $request->file('cancellation_document');
                $ext = strtolower($file->getClientOriginalExtension() ?: 'pdf');
                $fileName = 'leave_cancel_' . time() . '_' . uniqid() . '.' . $ext;
                $path = public_path('uploads/cancellation_documents');
                if (!file_exists($path)) {
                    @mkdir($path, 0777, true);
                    }
                $file->move($path, $fileName);
                } catch (\Exception $e) {
                \Log::warning('Leave cancel upload notice: ' . $e->getMessage());
                }
            }

        // Handle cancelled and retained dates from request
        $cancelledDates = $request->input('cancelled_dates', []);
        $cancelledDatesStr = is_array($cancelledDates) ? implode(', ', $cancelledDates) : (string)$cancelledDates;
        $reasonStr = $request->filled('cancellation_reason') ? $request->cancellation_reason : 'None';
        $historyDetails = !empty($cancelledDatesStr) ? " (Dates to Cancel: {$cancelledDatesStr    })" : "";

        // Update leave history log
        $historyEntry = "[" . now()->format('d-m-Y h:i A') . "] Leave cancellation requested by employee (" . ($leave->employee->full_name ?? 'Employee') . "){$historyDetails    }. Reason: " . $reasonStr . " [Document: " . $fileName . "]";
        $existingHistory = trim((string)($leave->action_history_log ?? ''));
        $updatedHistory = !empty($existingHistory) ? $existingHistory . "\n" . $historyEntry : $historyEntry;

        $leave->update([
            'leave_cancellation_status' => 'Pending',
            'cancellation_status'       => 'Pending',
            'hod_cancellation_status'   => null,
            'registrar_cancellation_status' => null,
            'vc_cancellation_status'    => null,
            'cancellation_document'     => $fileName,
            'cancellation_reason'       => $request->cancellation_reason,
            'cancellation_requested_at' => now(),
            'cancellation_requested_by' => $empId,
            'action_history_log'        => $updatedHistory,
        ]);

        // Find who approved this leave
        $approverEmpId = null;
        $approverRole = 'Approver';
        if (strtolower(trim($leave->III_Approval_status ?? '')) === 'approved' && !empty($leave->III_Approved_by)) {
            $approverEmpId = $leave->III_Approved_by;
            $approverRole = 'Vice Chancellor (VC)';
            } elseif (strtolower(trim($leave->II_Approval_status ?? '')) === 'approved' && !empty($leave->II_Approved_by)) {
            $approverEmpId = $leave->II_Approved_by;
            $approverRole = 'Registrar';
            } elseif (strtolower(trim($leave->I_Approval_status ?? '')) === 'approved' && !empty($leave->I_Approved_by)) {
            $approverEmpId = $leave->I_Approved_by;
            $approverRole = 'HOD';
            }

        // Send notification to the approver
        try {
            $applicantName = trim(($leave->employee->first_name ?? '') . ' ' . ($leave->employee->last_name ?? '')) ?: 'Employee';
            $notifText = "Leave cancellation request submitted by {$applicantName    } for Leave (Dates: {$leave->start_date    } to {$leave->end_date    }). Reason: {$request->cancellation_reason    }";

            if ($approverEmpId) {
                $approverEmp = Employee::find($approverEmpId);
                $notifiableUser = User::where('id', $approverEmpId)->first() ?? ($approverEmp?->email ? User::where('email', $approverEmp->email)->first() : null);
                if ($notifiableUser) {
                    $notifiableUser->notify(new LeaveNotification($notifText));
                    }
                } else {
                // If no specific approver id, notify admins
                $admins = User::whereIn('role_users_id', [1, 3])->get();
                foreach ($admins as $adm) {
                    $adm->notify(new LeaveNotification($notifText));
                    }
                }
            } catch (\Exception $e) {
            \Log::warning('Leave cancellation notification failed: ' . $e->getMessage());
            }

        return response()->json([
            'success' => __('Leave cancellation request submitted successfully with attached PDF. It has been sent to the approving authority for cancellation approval.'),
        ]);
        }

    /**
     * Approver / Admin acts on the cancellation request (Approve or Reject).
     */
    public function handleCancellationAction(Request $request)
    {
        return $this->processLeaveCancellationAction($request, 'Authority');
        }

    public function processLeaveCancellationAction(Request $request, $role = 'Authority')
    {
        $request->validate([
            'leave_id' => 'required',
            'action_type' => 'required|in:approve,reject',
        ]);

        $leave = leave::findOrFail($request->leave_id);
        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, $role);

        if ($request->action_type === 'approve') {
            $leave->update([
                'cancellation_status' => 'Approved',
                'status' => 'Cancelled',
                'I_Approval_status' => 'Cancelled',
                'II_Approval_status' => 'Cancelled',
                'III_Approval_status' => 'Cancelled',
                'cancellation_approved_at' => now(),
                'cancellation_approved_by' => $loggedUser ? $loggedUser->id : null,
                'action_history_log' => trim(($leave->action_history_log ?? '') . "\n[" . now()->format('d-m-Y h:i A') . "] Cancellation approved by " . $adminName . ". Remarks: " . ($request->remarks ?? 'None')),
            ]);
            return response()->json(['success' => __('Leave cancellation approved successfully.')]);
            } else {
            $leave->update([
                'cancellation_status' => 'Rejected',
                'cancellation_rejected_at' => now(),
                'cancellation_rejected_by' => $loggedUser ? $loggedUser->id : null,
                'cancellation_rejection_remarks' => $request->remarks,
                'action_history_log' => trim(($leave->action_history_log ?? '') . "\n[" . now()->format('d-m-Y h:i A') . "] Cancellation rejected by " . $adminName . ". Remarks: " . ($request->remarks ?? 'None')),
            ]);
            return response()->json(['success' => __('Leave cancellation rejected.')]);
            }
        }

    public function forwardLeave(Request $request)
    {
        $request->validate([
            'leave_id' => 'required',
            'forwarded_to' => 'required',
        ]);

        $leave = leave::findOrFail($request->leave_id);
        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'Admin');

        $updateData = [
            'status' => 'Pending',
            'approved_by' => $adminName,
            'action_date' => now(),
        ];

        if (empty($leave->I_Approval_status) || strtolower($leave->I_Approval_status) === 'pending') {
            $updateData['I_Approval_status'] = 'Forwarded';
            $updateData['I_Approval_forward_date'] = now();
            $updateData['II_Approval_status'] = 'Pending';
            $updateData['II_Approved_by'] = $request->forwarded_to;
            } elseif (empty($leave->II_Approval_status) || strtolower($leave->II_Approval_status) === 'pending') {
            $updateData['II_Approval_status'] = 'Forwarded';
            $updateData['II_Approval_forward_date'] = now();
            $updateData['III_Approval_status'] = 'Pending';
            $updateData['III_Approved_by'] = $request->forwarded_to;
            } else {
            $updateData['III_Approved_by'] = $request->forwarded_to;
            }

        if ($request->hasFile('supporting_document')) {
            try {
                $file = $request->file('supporting_document');
                $fileName = time() . '_' . $file->getClientOriginalName();
                $path = public_path('uploads/supporting_documents');
                if (!file_exists($path)) {
                    @mkdir($path, 0777, true);
                    }
                $file->move($path, $fileName);
                $updateData['supporting_document'] = $fileName;
                } catch (\Exception $e) {
                \Log::warning('Leave forward document upload notice: ' . $e->getMessage());
                }
            }

        $leave->update($updateData);

        return response()->json(['success' => __('Leave application forwarded successfully.')]);
        }

    public function getEmployeeInfo($id)
    {
        $emp = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->where('employees.id', $id)
            ->select(
                'employees.*',
                'colleges.id as college_id', 'colleges.name as college_name',
                'departments.id as department_id', 'departments.department_name',
                'designations.id as designation_id', 'designations.designation_name',
                'employee_types.id as employee_category_id', 'employee_types.name as employee_category_name',
                'statuses.id as nature_of_employment_id', 'statuses.status_title as nature_of_employment_name'
            )
            ->first();

        if ($emp) {
            $approvedLeavesCount = DB::table('leaves')
                ->where('employee_id', $id)
                ->where(function ($q) {
                    $q->whereRaw('LOWER(status) = ?', ['approved'])
                      ->orWhereRaw('LOWER(III_Approval_status) = ?', ['approved']);
                    })
                ->whereYear('start_date', now()->year)
                ->count();

            $emp->approved_leaves_count = $approvedLeavesCount;
            $emp->is_leave_limit_exceeded = ($approvedLeavesCount >= 8);

            // Fetch eligible leaves for this employee
            $eligibleLeaves = \App\Traits\LeaveFormatTrait::getEligibleLeaveTypesForEmployee($emp);
            $emp->eligible_leave_types = $eligibleLeaves->map(function ($lt) {
                return [
                    'id'            => $lt->id,
                    'leave_type'    => $lt->leave_type,
                    'allocated_day' => (int)($lt->allocated_day ?? 0),
                    'short_name'    => $lt->short_name,
                ];
                })->values();
            }

        return response()->json($emp);
        }

    public function store(Request $request)
    {
        $loggedUser = auth()->user();
        $isAdmin = $loggedUser && ($loggedUser->role_users_id == 1 || $loggedUser->role_users_id == 3);

        if (!$isAdmin && $loggedUser) {
            $selfEmployee = DB::table('employees')
                ->where(function ($q) use ($loggedUser) {
                    $q->where('id', $loggedUser->id);
                    if (!empty($loggedUser->email)) {
                        $q->orWhere('email', $loggedUser->email);
                        }
                    if (!empty($loggedUser->contact_no)) {
                        $q->orWhere('contact_no', $loggedUser->contact_no);
                        }
                    if (!empty($loggedUser->username)) {
                        $q->orWhere('staff_id', $loggedUser->username);
                        }
                    })
                ->first();
            $request->merge(['employee_id' => $selfEmployee ? $selfEmployee->id : ($request->employee_id ?: $loggedUser->id)]);
            } elseif (!$request->employee_id && $loggedUser) {
            $selfEmployee = DB::table('employees')
                ->where(function ($q) use ($loggedUser) {
                    $q->where('id', $loggedUser->id);
                    if (!empty($loggedUser->email)) {
                        $q->orWhere('email', $loggedUser->email);
                        }
                    if (!empty($loggedUser->contact_no)) {
                        $q->orWhere('contact_no', $loggedUser->contact_no);
                        }
                    if (!empty($loggedUser->username)) {
                        $q->orWhere('staff_id', $loggedUser->username);
                        }
                    })
                ->first();
            if ($selfEmployee) {
                $request->merge(['employee_id' => $selfEmployee->id]);
                }
            }

        if ($request->employee_id) {
            $empInfo = Employee::find($request->employee_id);
            if ($empInfo) {
                if (!$request->college_id) {
                    $request->merge(['college_id' => $empInfo->college_id ?? $request->company_id ?? College::value('id')]);
                    }
                if (!$request->department_id) {
                    $request->merge(['department_id' => $empInfo->department_id ?? department::value('id')]);
                    }
                if (!$request->designation_id) {
                    $request->merge(['designation_id' => $empInfo->designation_id ?? designation::value('id')]);
                    }
                if (!$request->employee_category_id) {
                    $request->merge(['employee_category_id' => $empInfo->employee_type_id ?? DB::table('employee_types')->value('id')]);
                    }
                if (!$request->nature_of_employment_id) {
                    $request->merge(['nature_of_employment_id' => $empInfo->status_id ?? DB::table('statuses')->value('id')]);
                    }
                }
            }

        // Auto calculate leave_return_date if not set
        if (!$request->leave_return_date && $request->start_date) {
            $dates = explode(',', $request->start_date);
            $lastDate = !empty($request->end_date) ? $request->end_date : end($dates);
            if ($lastDate) {
                try {
                    $returnDate = Carbon::parse(trim($lastDate))->addDay()->format('d-m-Y');
                    $request->merge(['leave_return_date' => $returnDate]);
                    } catch (\Exception $e) {
                    $request->merge(['leave_return_date' => trim($lastDate)]);
                    }
                }
            }

        if (!$request->leave_reason) {
            $request->merge(['leave_reason' => $request->description ?: 'Leave applied']);
            }

        // if (auth()->user()->can('store-leave') || auth()->user()) {
        $validator = Validator::make(
            $request->all(),
            [
                'leave_type' => 'required',
                'college_id' => 'required',
                'department_id' => 'required',
                'employee_id' => 'required',
                'designation_id' => 'required',
                'employee_category_id' => 'required',
                'nature_of_employment_id' => 'required',
                'start_date' => 'required',
                // 'end_date' => 'required|after_or_equal:start_date',
                'leave_reason' => 'required',
                'leave_return_date' => 'required',
                'replacement_during_leave' => 'nullable',
                'address_during_leave' => 'nullable',
                'phone_no' => 'nullable',
                'start_time' => 'nullable',
                'work_arrangement' => 'nullable',
                'description' => 'nullable',
                'purpose' => 'nullable',
                'supporting_document' => 'nullable|file|max:2048',
            ]
        );


        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
            }


        // dd($request->all());
        // $currentDate = new DateTime();
        // $requestStartDate = new DateTime($request->start_date);
        // $requestEndDate = new DateTime($request->end_date);

        // if ($requestStartDate < $currentDate->setTime(0, 0, 0, 0)) {
        //     throw new Exception('The start date is less than the current date');
        //     } else if ($requestEndDate < $currentDate->setTime(0, 0, 0, 0)) {
        //     throw new Exception('The end date is less than the current date');
        //     }

        $dates = explode(',', $request->start_date);
        $dates = array_map('trim', $dates);
        $startDate = !empty($dates) && !empty($dates[0]) ? \Carbon\Carbon::parse($dates[0])->format('Y-m-d') : null;
        $endDate = !empty($dates) && !empty(end($dates)) ? \Carbon\Carbon::parse(end($dates))->format('Y-m-d') : null;

        $leaveType = LeaveType::findOrFail($request->leave_type);
        $data = [];
        $data['leave_type_id'] = $request->leave_type;
        $data['college_id'] = $request->college_id;
        $data['department_id'] = $request->department_id;
        $data['employee_id'] = $request->employee_id;
        $data['designation_id'] = $request->designation_id;
        $data['employee_category_id'] = $request->employee_category_id;
        $data['nature_of_employment_id'] = $request->nature_of_employment_id;
        $data['start_date'] = $startDate;
        $data['start_time'] = $request->start_time;
        $data['end_date'] = $endDate;
        $data['total_days'] = !empty($request->diff_date_hidden) ? $request->diff_date_hidden : (count(array_filter($dates)) ?: 1);
        $data['leave_reason'] = $request->leave_reason;
        $data['leave_return_date'] = $request->leave_return_date;
        $data['replacement_during_leave'] = $request->replacement_during_leave;
        $data['address_during_leave'] = $request->address_during_leave;
        $data['phone_no'] = $request->phone_no;
        $data['work_arrangement'] = $request->work_arrangement;
        $applicantEmpId = (int)$request->employee_id;
        $applicantEmp = Employee::find($applicantEmpId);

        // Prevent duplicate rapid submissions (e.g. user multi-tapping the submit button)
        $recentDuplicate = DB::table('leaves')
            ->where('employee_id', $applicantEmpId)
            ->where('leave_type_id', $data['leave_type_id'])
            ->where('start_date', $data['start_date'])
            ->where('end_date', $data['end_date'])
            ->where('created_at', '>=', now()->subSeconds(60))
            ->exists();

        if ($recentDuplicate) {
            return response()->json([
                'error' => __('Your leave application for these dates has already been submitted. Please do not submit again.')
            ], 422);
            }

        if ($applicantEmp && !\App\Traits\LeaveFormatTrait::isLeaveTypeEligibleForEmployee($data['leave_type_id'], $applicantEmp)) {
            return response()->json([
                'error' => __('This leave type is not applicable for this employee based on category and employment nature.')
            ], 422);
            }

        $requestedDays = (float)$data['total_days'];
        $restInfo = $this->getEmployeeLeaveRestDays($applicantEmpId, $data['leave_type_id']);
        $remainingDays = (float)($restInfo['rest_days'] ?? 0);
        $allocatedDays = (float)($restInfo['allocated_days'] ?? 0);
        $approvedDays = (float)($restInfo['approved_days'] ?? 0);

        if ($remainingDays <= 0) {
            return response()->json([
                'error' => __("You do not have any remaining leave days left for this leave type (Allocated: :allocated, Approved: :approved, Remaining: 0).", [
                    'allocated' => $allocatedDays,
                    'approved'  => $approvedDays,
                ])
            ], 422);
            }

        if ($requestedDays > $remainingDays) {
            return response()->json([
                'error' => __("Requested days (:requested) exceed your remaining leave quota (:remaining day(s)) for this leave type.", [
                    'requested' => $requestedDays,
                    'remaining' => $remainingDays,
                ])
            ], 422);
            }

        $applicantEmp = Employee::find($applicantEmpId);
        $applicantDesignationName = strtoupper(trim($applicantEmp?->designation?->designation_name ?? ''));

        $regId = $this->getRegistrarEmployeeId();
        $vcId = $this->getVCEmployeeId();
        $hodId = $this->getHodEmployeeId($data['department_id'] ?? $request->department_id);

        $isApplicantRegistrar = ($applicantEmpId === $regId || str_contains($applicantDesignationName, 'REGISTRAR'));
        $isApplicantVC = ($applicantEmpId === $vcId || str_contains($applicantDesignationName, 'VICE CHANCELLOR'));
        $isApplicantHOD = ($applicantEmpId === $hodId || DB::table('department_heads')->where('department_head', $applicantEmpId)->where('status', 1)->exists());

        if ($isApplicantRegistrar) {
            // Registrar's leave goes directly to Vice Chancellor (Level 3)
            $data['status'] = 'Pending';
            $data['I_Approval_status'] = null;
            $data['I_Approved_by'] = null;
            $data['II_Approval_status'] = null;
            $data['II_Approved_by'] = null;
            $data['III_Approval_status'] = 'Pending';
            $data['III_Approved_by'] = $vcId;
            } elseif ($isApplicantHOD) {
            // HOD's leave goes directly to Registrar (Level 2)
            $data['status'] = 'Pending';
            $data['I_Approval_status'] = null;
            $data['I_Approved_by'] = null;
            $data['II_Approval_status'] = 'Pending';
            $data['II_Approved_by'] = $regId;
            $data['III_Approval_status'] = null;
            $data['III_Approved_by'] = null;
            } elseif ($isApplicantVC) {
            // VC's leave
            $data['status'] = 'Approved';
            $data['I_Approval_status'] = 'Approved';
            $data['II_Approval_status'] = 'Approved';
            $data['III_Approval_status'] = 'Approved';
            $data['III_Approved_by'] = $vcId;
            } else {
            // Regular employee leave goes to HOD (Level 1)
            $data['status'] = 'Pending';
            $data['I_Approval_status'] = 'Pending';
            $data['II_Approval_status'] = null;
            $data['III_Approval_status'] = null;
            if ($hodId) {
                $data['I_Approved_by'] = $hodId;
                }
            }

        $file = $request->supporting_document;
        if (isset($file) && $file->isValid()) {
            $file_name = 'leave_' . time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
            $upload_path = public_path('uploads/supporting_documents');
            if (!file_exists($upload_path)) {
                mkdir($upload_path, 0777, true);
                }
            $file->move($upload_path, $file_name);
            $data['supporting_document'] = $file_name;
            }

        $leave = null;

        try {
            DB::transaction(function () use ($request, &$data, &$leave) {
                $this->employeeLeaveDays(null, $request, $request->employee_id, false);
                $leave = leave::create($data);
                });

            try {
                $emp = Employee::find($request->employee_id);
                $text = "Your leave application (" . ($leaveType->leave_type ?? 'Leave') . ") for " . $data['total_days'] . " day(s) starting from " . $data['start_date'] . " has been submitted successfully.";

                $notifiableUser = User::where('id', $request->employee_id)->first() ?? User::where('email', $emp->email ?? '')->first();
                if ($notifiableUser) {
                    $notifiableUser->notify(new LeaveNotification($text));
                    }

                // Leave notifications are not sent to admin panel
                // $adminUsers = User::whereIn('role_users_id', [1, 3])->get();
                // foreach ($adminUsers as $admin) {
                //     $admin->notify(new LeaveNotificationToAdmin());
                //     }
                } catch (\Exception $ne) {
                // Ignore notification failure — leave record is already saved.
                }
            } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 422);
            }

        if (empty($leave)) {
            return response()->json(['error' => __('Leave could not be saved. Please try again.')], 422);
            }

        return response()->json(['success' => __('Data Added successfully.')]);
        }

    public function show($id)
    {
        if (request()->ajax() || request()->wantsJson() || true) {
            $data = leave::findOrFail($id);
            $leave_type_name = $data->LeaveType->leave_type ?? '';
            $college_name = $data->college->name ?? '';
            $department = $data->department->department_name ?? '';
            $employee_name = $data->employee->full_name ?? '';

            $designation_name = $data->employee?->designation?->designation_name ?? '';
            $employee_category = $data->employee?->employeeType?->name ?? '';
            $nature_of_employment = $data->employee?->status?->status_title ?? '';
            $staff_id = $data->employee?->staff_id ?? '';
            $employee_phone = $data->employee?->contact_no ?? '';

            $start_date_name = $data->start_date;
            $end_date_name = $data->end_date;

            // Fetch row with authority joins to format authority columns
            $row = DB::table('leaves')
                ->leftJoin('employees as hod_emp', 'leaves.I_Approved_by', '=', 'hod_emp.id')
                ->leftJoin('name_prefixes as hod_prefix', 'hod_emp.prefix_id', '=', 'hod_prefix.id')
                ->leftJoin('employees as reg_emp', 'leaves.II_Approved_by', '=', 'reg_emp.id')
                ->leftJoin('name_prefixes as reg_prefix', 'reg_emp.prefix_id', '=', 'reg_prefix.id')
                ->leftJoin('employees as vc_emp', 'leaves.III_Approved_by', '=', 'vc_emp.id')
                ->leftJoin('name_prefixes as vc_prefix', 'vc_emp.prefix_id', '=', 'vc_prefix.id')
                ->select(
                    'leaves.*',
                    DB::raw("TRIM(CONCAT(COALESCE(hod_prefix.prefix_name, ''), ' ', COALESCE(hod_emp.first_name, ''), ' ', COALESCE(hod_emp.last_name, ''))) as hod_name"),
                    DB::raw("TRIM(CONCAT(COALESCE(reg_prefix.prefix_name, ''), ' ', COALESCE(reg_emp.first_name, ''), ' ', COALESCE(reg_emp.last_name, ''))) as reg_name"),
                    DB::raw("TRIM(CONCAT(COALESCE(vc_prefix.prefix_name, ''), ' ', COALESCE(vc_emp.first_name, ''), ' ', COALESCE(vc_emp.last_name, ''))) as vc_name")
                )
                ->where('leaves.id', $id)
                ->first();

            $hod_html = $row ? $this->formatAuthorityColumn($row, 'hod') : '';
            $reg_html = $row ? $this->formatAuthorityColumn($row, 'reg') : '';
            $vc_html  = $row ? $this->formatAuthorityColumn($row, 'vc') : '';

            $restInfo = $this->getEmployeeLeaveRestDays($data->employee_id, $data->leave_type_id);

            return response()->json([
                'data' => $data,
                'leave_type_name' => $leave_type_name,
                'college_name' => $college_name,
                'department' => $department,
                'employee_name' => $employee_name,
                'designation_name' => $designation_name,
                'employee_category' => $employee_category,
                'nature_of_employment' => $nature_of_employment,
                'staff_id' => $staff_id,
                'employee_phone' => $employee_phone,
                'start_date_name' => $start_date_name,
                'end_date_name' => $end_date_name,
                'approved_by' => $data->approved_by ?? '',
                'action_date_formatted' => !empty($data->action_date) ? Carbon::parse($data->action_date)->format('d-m-Y h:i A') : '',
                'hod_status_html' => $hod_html,
                'reg_status_html' => $reg_html,
                'vc_status_html'  => $vc_html,
                'rest_days'       => $restInfo['rest_days'] ?? 0,
                'allocated_days'  => $restInfo['allocated_days'] ?? 0,
                'base_allocated'  => $restInfo['base_allocated'] ?? 0,
                'carried_forward' => $restInfo['carried_forward'] ?? 0,
                'approved_days'   => $restInfo['approved_days'] ?? 0,
                'is_carry_forward'=> $restInfo['is_carry_forward'] ?? false,
            ]);
            }
        }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = leave::findOrFail($id);

            $logged_user = auth()->user();
            $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

            $st = strtolower(trim($data->status ?? ''));
            $iSt = strtolower(trim($data->I_Approval_status ?? ''));
            $iiSt = strtolower(trim($data->II_Approval_status ?? ''));
            $iiiSt = strtolower(trim($data->III_Approval_status ?? ''));

            $isForwarded = $iSt === 'forwarded'
                || $iiSt === 'forwarded'
                || $iiiSt === 'forwarded'
                || $st === 'forwarded';

            $isApproved = ($st === 'approved' || $iSt === 'approved' || $iiSt === 'approved' || $iiiSt === 'approved');
            $isRejected = ($st === 'rejected' || $iSt === 'rejected' || $iiSt === 'rejected' || $iiiSt === 'rejected');

            if (!$isAdmin) {
                if ($isForwarded) {
                    return response()->json(['error' => __('This leave application has been forwarded by the HOD and cannot be edited.')], 403);
                    }
                if ($isApproved) {
                    return response()->json(['error' => __('Approved leave applications cannot be edited.')], 403);
                    }
                }

            $leaveStartDate = $data->getRawOriginal('start_date');

            $departments = department::select('id', 'department_name')
                ->where('college_id', $data->college_id)->get();

            $emp = Employee::find($data->employee_id);
            $eligibleLeaves = $emp ? \App\Traits\LeaveFormatTrait::getEligibleLeaveTypesForEmployee($emp) : collect();

            return response()->json([
                'data' => $data,
                'employees' => $employees,
                'departments' => $departments,
                'leaveStartDate' => $leaveStartDate,
                'is_rejected' => $isRejected,
                'rejection_comment' => $data->I_Approval_comment ?? '',
                'rejection_date' => $data->I_Approval_rejected_date ?? $data->action_date ?? '',
                'eligible_leave_types' => $eligibleLeaves->map(function ($lt) {
                    return [
                        'id'            => $lt->id,
                        'leave_type'    => $lt->leave_type,
                        'allocated_day' => (int)($lt->allocated_day ?? 0),
                        'short_name'    => $lt->short_name,
                    ];
                    })->values(),
            ]);
            }
        }

    public function update(Request $request)
    {
        $logged_user = auth()->user();

        $id = $request->hidden_id;

        $leave = leave::findOrFail($id);

        $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

        $st = strtolower(trim($leave->status ?? ''));
        $iSt = strtolower(trim($leave->I_Approval_status ?? ''));
        $iiSt = strtolower(trim($leave->II_Approval_status ?? ''));
        $iiiSt = strtolower(trim($leave->III_Approval_status ?? ''));

        $isForwarded = $iSt === 'forwarded'
            || $iiSt === 'forwarded'
            || $iiiSt === 'forwarded'
            || $st === 'forwarded';

        $isApproved = ($st === 'approved' || $iSt === 'approved' || $iiSt === 'approved' || $iiiSt === 'approved');
        $isRejected = ($st === 'rejected' || $iSt === 'rejected' || $iiSt === 'rejected' || $iiiSt === 'rejected');

        if (!$isAdmin) {
            if ($isForwarded) {
                return response()->json(['error' => __('This leave application has been forwarded by the HOD and cannot be edited.')], 422);
                }
            if ($isApproved) {
                return response()->json(['error' => __('Approved leave applications cannot be edited.')], 422);
                }
            }

        if ($request->employee_id) {
            $empInfo = Employee::find($request->employee_id);
            if ($empInfo) {
                if (!$request->college_id) {
                    $request->merge(['college_id' => $empInfo->college_id ?? College::value('id')]);
                    }
                if (!$request->department_id) {
                    $request->merge(['department_id' => $empInfo->department_id ?? department::value('id')]);
                    }
                if (!$request->designation_id) {
                    $request->merge(['designation_id' => $empInfo->designation_id ?? designation::value('id')]);
                    }
                if (!$request->employee_category_id) {
                    $request->merge(['employee_category_id' => $empInfo->employee_type_id ?? DB::table('employee_types')->value('id')]);
                    }
                if (!$request->nature_of_employment_id) {
                    $request->merge(['nature_of_employment_id' => $empInfo->status_id ?? DB::table('statuses')->value('id')]);
                    }
                }
            }

        $validator = Validator::make(
            $request->all(),
            [
                'leave_type' => 'required',
                'college_id' => 'required',
                'department_id' => 'required',
                'employee_id' => 'required',
                'designation_id' => 'required',
                'employee_category_id' => 'required',
                'nature_of_employment_id' => 'required',
                'start_date' => 'required',
                'leave_reason' => 'required',
                'leave_return_date' => 'required',
                'replacement_during_leave' => 'nullable',
                'address_during_leave' => 'nullable',
                'phone_no' => 'nullable',
                'start_time' => 'nullable',
                'work_arrangement' => 'nullable',
                'description' => 'nullable',
                'purpose' => 'nullable',
                'supporting_document' => 'nullable|file|max:2048',
                'diff_date_hidden' => 'nullable|numeric'
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
            }


        $dates = explode(',', $request->start_date);
        $dates = array_map('trim', $dates);
        $startDate = !empty($dates) && !empty($dates[0]) ? \Carbon\Carbon::parse($dates[0])->format('Y-m-d') : null;
        $endDate = !empty($dates) && !empty(end($dates)) ? \Carbon\Carbon::parse(end($dates))->format('Y-m-d') : null;

        $data = [];

        $data['leave_type_id'] = $request->leave_type;
        $data['college_id'] = $request->college_id;
        $data['department_id'] = $request->department_id;
        $data['employee_id'] = $request->employee_id;
        $data['designation_id'] = $request->designation_id;
        $data['employee_category_id'] = $request->employee_category_id;
        $data['nature_of_employment_id'] = $request->nature_of_employment_id;
        $data['start_date'] = $startDate;
        $data['start_time'] = $request->start_time;
        $data['end_date'] = $endDate;
        $data['total_days'] = !empty($request->diff_date_hidden) ? $request->diff_date_hidden : (count(array_filter($dates)) ?: 1);
        $data['leave_reason'] = $request->leave_reason;
        $data['leave_return_date'] = $request->leave_return_date;
        $data['replacement_during_leave'] = $request->replacement_during_leave;
        $data['address_during_leave'] = $request->address_during_leave;
        $data['phone_no'] = $request->phone_no;
        $data['work_arrangement'] = $request->work_arrangement;
        $data['description'] = $request->description;
        $data['status'] = 'Pending';
        $data['I_Approval_status'] = 'Pending';
        $data['II_Approval_status'] = null;
        $data['III_Approval_status'] = null;
        $data['action_date'] = null;
        $data['approved_by'] = null;

        $file = $request->supporting_document;
        if (isset($file) && $file->isValid()) {
            $file_name = 'leave_' . time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
            $upload_path = public_path('uploads/supporting_documents');
            if (!file_exists($upload_path)) {
                mkdir($upload_path, 0777, true);
                }
            $file->move($upload_path, $file_name);
            $data['supporting_document'] = $file_name;
            }

        $requestedDays = (float)$data['total_days'];
        $restInfo = $this->getEmployeeLeaveRestDays($request->employee_id, $request->leave_type);
        $remainingDays = (float)($restInfo['rest_days'] ?? 0);

        // If the existing leave was approved, credit its days back to remaining quota for this check
        if ($leave && (
            strtolower($leave->status ?? '') === 'approved' ||
            strtolower($leave->III_Approval_status ?? '') === 'approved' ||
            strtolower($leave->II_Approval_status ?? '') === 'approved'
        ) && (int)$leave->leave_type_id === (int)$request->leave_type) {
            $remainingDays += (float)($leave->total_days ?? 0);
            }

        if ($remainingDays <= 0) {
            return response()->json([
                'error' => __("You have 0 remaining leave days left for this leave type.")
            ], 422);
            }

        if ($requestedDays > $remainingDays) {
            return response()->json([
                'error' => __("Requested days (:requested) exceed your remaining leave quota (:remaining day(s)) for this leave type.", [
                    'requested' => $requestedDays,
                    'remaining' => $remainingDays,
                ])
            ], 422);
            }

        try {
            $this->employeeLeaveDays($leave, $request, $request->employee_id, false);
            $leave->update($data);
            } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 422);
            }
        return response()->json(['success' => __('Data is successfully updated')]);
        }


    private function employeeLeaveDays($leave, $request, $employee_id, $isRestore)
    {
        // Employees can apply for any number of days (8, 10, 15, etc.) without quota restrictions
        return;
        }


    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
            }
        $logged_user = auth()->user();
        $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

        $leave = leave::findOrFail($id);

        $st = strtolower(trim($leave->status ?? ''));
        $iSt = strtolower(trim($leave->I_Approval_status ?? ''));
        $iiSt = strtolower(trim($leave->II_Approval_status ?? ''));
        $iiiSt = strtolower(trim($leave->III_Approval_status ?? ''));

        $isForwarded = $iSt === 'forwarded'
            || $iiSt === 'forwarded'
            || $iiiSt === 'forwarded'
            || $st === 'forwarded';

        $isProcessed = $isForwarded
            || in_array($st, ['approved', 'rejected'])
            || in_array($iSt, ['approved', 'rejected'])
            || in_array($iiSt, ['approved', 'rejected'])
            || in_array($iiiSt, ['approved', 'rejected']);

        if (!$isAdmin && $isProcessed) {
            return response()->json(['error' => __('This leave application has been forwarded by the HOD and cannot be deleted.')], 422);
            }

        $leave->delete();

        return response()->json(['success' => __('Data is successfully deleted')]);
        }


    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
            }
        $logged_user = auth()->user();
        $isAdmin = $logged_user && ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3);

        $leave_id = $request['leaveIdArray'] ?? [];
        if (empty($leave_id)) {
            return response()->json(['error' => __('Please select at least one leave to delete.')], 422);
            }

        $query = leave::whereIntegerInRaw('id', $leave_id);

        if (!$isAdmin) {
            $query->where(function ($q) {
                $q->whereNull('I_Approval_status')
                  ->orWhere('I_Approval_status', '')
                  ->orWhereRaw('LOWER(I_Approval_status) = ?', ['pending']);
                })
            ->where(function ($q) {
                $q->whereNull('status')
                  ->orWhere('status', '')
                  ->orWhereRaw('LOWER(status) = ?', ['pending']);
                });
            }

        $deletedCount = $query->delete();
        if ($deletedCount > 0) {
            return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Leave')])]);
            } else {
            return response()->json(['error' => __('Selected leave(s) cannot be deleted as they have already been forwarded or processed.')], 422);
            }
        }

    public function calendarableDetails($id)
    {
        if (request()->ajax()) {
            $data = Leave::with(
                'college:id,name',
                'LeaveType:id,leave_type',
                'employee:id,first_name,last_name'
            )->findOrFail($id);

            $new = [];

            $new['college'] = $data->college->name ?? '';
            $new['Employee'] = $data->employee->full_name ?? '';
            $new['Arrangement Type'] = $data->LeaveType->leave_type ?? '';
            $new['Start Date'] = $data->start_date;
            $new['End Date'] = $data->end_date;
            $new['Leave Reason'] = $data->leave_reason;
            $new['Remarks'] = $data->remarks;
            $new['Status'] = 'Approved';

            return response()->json(['data' => $new]);
            }
        }

    public function getRemainingLeaveDays(Request $request)
    {
        $employeeId = $request->employee_id;
        $leaveTypeId = $request->leave_type_id;

        if (!$employeeId) {
            return response()->json([
                'remaining_days'   => 0,
                'rest_days'        => 0,
                'allocated_days'   => 0,
                'base_allocated'   => 0,
                'carried_forward'  => 0,
                'approved_count'   => 0,
                'approved_days'    => 0,
                'is_carry_forward' => false,
                'show_alert'       => false,
            ]);
            }

        $restInfo = $this->getEmployeeLeaveRestDays($employeeId, $leaveTypeId);
        $remainingDays = $restInfo['rest_days'];

        return response()->json([
            'remaining_days'   => $remainingDays,
            'rest_days'        => $remainingDays,
            'allocated_days'   => $restInfo['allocated_days'],
            'base_allocated'   => $restInfo['base_allocated'] ?? 0,
            'carried_forward'  => $restInfo['carried_forward'] ?? 0,
            'approved_days'    => $restInfo['approved_days'],
            'is_carry_forward' => $restInfo['is_carry_forward'] ?? false,
        ]);
        }


    public function I_Approval_pending()
    {
        $loggedUser = auth()->user();
        $employee = DB::table('employees')->where('id', $loggedUser->id)->first();
        if (!$employee && !empty($loggedUser->username)) {
            $employee = DB::table('employees')->where('staff_id', $loggedUser->username)->first();
            }
        $empId = $employee ? $employee->id : $loggedUser->id;

        $query = DB::table('leaves')
            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title'
            )
            ->whereIn('leaves.status', ['Pending']);

        if ($loggedUser->role_users_id != 1 && $loggedUser->role_users_id != 3) {
            $query->where('leaves.I_Approved_by', $empId);
            }
        if ($empId) {
            $query->where('leaves.employee_id', '!=', $empId);
            }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.I_Approval_leave.index', compact('leaves'));
        }

    public function I_Approval_edit($id)
    {

        $leave = DB::table('leaves')->where('id', $id)->where('status', 'Pending')->first();
        $employees = Employee::select('id', 'first_name', 'last_name')->where('is_active', 1)->get();
        $departments = department::select('id', 'department_name')->get();

        return view('timesheet.leave.I_Approval_leave.edit', compact('leave', 'employees', 'departments'));
        }

    public function I_Approval_update(Request $request, $id)
    {

        $request->validate([
            'I_Approval_status' => 'required',
            'I_Approval_comment' => 'required',
            'forwarded_to' => 'required',
        ]);

        $updateData = [
            'I_Approval_status' => $request->I_Approval_status,
            'I_Approval_forward_date' => null,
            'I_Approval_rejected_date' => null,
        ];

        if ($request->filled('department_id')) {
            $updateData['department_id'] = $request->department_id;
            }

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'Authority');
        $leave_data = DB::table('leaves')->where('id', $id)->first();
        $adminId = $this->getHodEmployeeId($leave_data->department_id ?? ($request->department_id ?? null), $loggedUser);

        $updateData['I_Approved_by'] = $adminId;

        if ($request->I_Approval_status == 'Forwarded' || strtolower($request->I_Approval_status) == 'forwarded') {
            $updateData['I_Approval_status'] = 'Forwarded';
            $updateData['I_Approval_forward_date'] = now();
            $updateData['status'] = 'Pending';
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();

            // Pre-populate Level 2
            $updateData['II_Approval_status'] = 'Pending';
            $updateData['II_Approved_by'] = $request->forwarded_to;

            } elseif ($request->I_Approval_status == 'Rejected') {
            $currentTime = now()->format('d-m-Y h:i A');
            $remarksText = trim((string)($request->I_Approval_comment ?: ''));
            $newCommentEntry = "[{$currentTime    } - Rejected by {$adminName    }]: " . ($remarksText ?: 'No remarks provided');
            $existingComment = trim((string)($leave_data->I_Approval_comment ?? ''));
            $updateData['I_Approval_comment'] = !empty($existingComment)
                ? $existingComment . "\n----------------------------------------\n" . $newCommentEntry
                : $newCommentEntry;

            $updateData['I_Approval_rejected_date'] = now();
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            $updateData['status'] = 'Rejected';

            } elseif ($request->I_Approval_status == 'Approved') {

            $updateData['I_Approval_comment'] = $request->I_Approval_comment;
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            }

        if ($request->I_Approval_status == 'Approved') {
            $authorities = DB::table('leave_approval_authority')
                ->whereRaw("FIND_IN_SET(?, leave_type)", [$leave_data->leave_type_id])
                ->get();

            $hasNoFurtherApproval = $authorities->every(function ($row) {
                return is_null($row->II_authority) || $row->II_authority == '';
                });

            if ($hasNoFurtherApproval) {

                $updateData['status'] = 'Approved';

                // try {
                //     $this->employeeLeaveTypeDataManage($leave_data, $leave_data->employee_id, true);
                //     } catch (Exception $e) {
                //     return response()->json(['error' => $e->getMessage()]);
                //     }
                }
            }
        DB::table('leaves')->where('id', $id)->update($updateData);
        $this->syncEmployeeRemainingLeaves($leave_data->employee_id);

        try {
            $emp = Employee::find($leave_data->employee_id);
            $notifiableUser = User::where('id', $leave_data->employee_id)->first() ?? User::where('email', $emp->email ?? '')->first();
            if ($notifiableUser) {
                $statusText = $updateData['status'] ?? $request->I_Approval_status;
                $notifiableUser->notify(new LeaveNotification("Your leave application has been {$statusText    }."));
                }
            } catch (\Exception $e) {
            // Ignore notification failure
            }

        return redirect()->route('leaves.I_Approval_pending')->with('success', 'Leave updated successfully.');
        }

    public function I_Approval_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('leave_incoming', 'leaves.id', '=', 'leave_incoming.leave_id')
            ->leftjoin('leave_out_going', 'leaves.id', '=', 'leave_out_going.leave_id')


            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
                 'leave_incoming.id as incoming_id',
                'leave_out_going.id as outgoing_id'
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Pending', 'Approved'])
            ->whereIn('leaves.I_Approval_status', ['Approved'])
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.I_Approval_leave.approved', compact('leaves'));
        }

    public function I_Approval_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')

            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Rejected'])
            ->whereIn('leaves.I_Approval_status', ['Rejected'])
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.I_Approval_leave.rejected', compact('leaves'));
        }

    // I_Approval Leave  End

    // II_Approval Leave  Start

    public function II_Approval_pending()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')

            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Pending'])
            ->where('leaves.I_Approval_status', 'Approved')
            ->where('leaves.II_Approval_status', null)
            ->where('leaves.III_Approval_status', null)
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.II_Approval_leave.index', compact('leaves'));
        }

    public function II_Approval_edit($id)
    {

        $leave = DB::table('leaves')->where('id', $id)->first();
        $employees = Employee::select('id', 'first_name', 'last_name')->where('is_active', 1)->get();
        $departments = department::select('id', 'department_name')->get();

        return view('timesheet.leave.II_Approval_leave.edit', compact('leave', 'employees', 'departments'));
        }
    public function II_Approval_update(Request $request, $id)
    {

        $request->validate([
            'II_Approval_status' => 'required',
            'II_Approval_comment' => 'required',
            'forwarded_to' => 'required',
        ]);

        $updateData = [
            'II_Approval_status' => $request->II_Approval_status,
            'II_Approval_approved_date' => null,
            'II_Approval_forward_date' => null,
            'II_Approval_rejected_date' => null,
        ];

        if ($request->filled('department_id')) {
            $updateData['department_id'] = $request->department_id;
            }

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'Authority');
        $adminId = $this->getRegistrarEmployeeId($loggedUser);
        $leave_data = DB::table('leaves')->where('id', $id)->first();

        $updateData['II_Approved_by'] = $adminId;

        if ($request->II_Approval_status == 'Forwarded' || strtolower($request->II_Approval_status) == 'forwarded') {
            $updateData['II_Approval_status'] = 'Forwarded';
            $updateData['II_Approval_forward_date'] = now();
            $updateData['status'] = 'Pending';
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();

            // Pre-populate Level 3
            $updateData['III_Approval_status'] = 'Pending';
            $updateData['III_Approved_by'] = $request->forwarded_to;

            } elseif ($request->II_Approval_status == "Rejected") {
            $currentTime = now()->format('d-m-Y h:i A');
            $remarksText = trim((string)($request->II_Approval_comment ?: ''));
            $newCommentEntry = "[{$currentTime    } - Rejected by {$adminName    }]: " . ($remarksText ?: 'No remarks provided');
            $existingComment = trim((string)($leave_data->I_Approval_comment ?? ''));
            $updatedComment = !empty($existingComment)
                ? $existingComment . "\n----------------------------------------\n" . $newCommentEntry
                : $newCommentEntry;

            $updateData['II_Approval_rejected_date'] = now();
            $updateData['II_Approval_comment'] = $request->II_Approval_comment;

            $updateData['I_Approval_rejected_date'] = now();
            $updateData['I_Approval_comment'] = $updatedComment;
            $updateData['I_Approval_status'] = 'Rejected';

            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            $updateData['status'] = 'Rejected';
            } elseif ($request->II_Approval_status == 'Approved') {

            $updateData['II_Approval_approved_date'] = now();
            $updateData['II_Approval_comment'] = $request->II_Approval_comment;
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            }

        if ($request->II_Approval_status == 'Approved') {
            $authorities = DB::table('leave_approval_authority')
                ->whereRaw("FIND_IN_SET(?, leave_type)", [$leave_data->leave_type_id])
                ->get();

            $hasNoFurtherApproval = $authorities->every(function ($row) {
                return is_null($row->III_authority) || $row->III_authority == '';
                });

            if ($hasNoFurtherApproval) {

                $updateData['status'] = 'Approved';

                // try {
                //     $this->employeeLeaveTypeDataManage($leave_data, $leave_data->employee_id, true);
                //     } catch (Exception $e) {
                //     return response()->json(['error' => $e->getMessage()]);
                //     }
                }
            }
        DB::table('leaves')->where('id', $id)->update($updateData);
        $this->syncEmployeeRemainingLeaves($leave_data->employee_id);

        return redirect()->route('leaves.II_Approval_pending')->with('success', 'Leave updated successfully.');
        }

    public function II_Approval_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('leave_incoming', 'leaves.id', '=', 'leave_incoming.leave_id')
            ->leftjoin('leave_out_going', 'leaves.id', '=', 'leave_out_going.leave_id')


            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
                 'leave_incoming.id as incoming_id',
                'leave_out_going.id as outgoing_id'
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Pending', 'Approved'])
            ->where('leaves.I_Approval_status', 'Approved')
            ->where('leaves.II_Approval_status', 'Approved')
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.II_Approval_leave.approved', compact('leaves'));
        }
    public function II_Approval_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')

            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Rejected'])
            ->where('leaves.I_Approval_status', 'Rejected')
            ->where('leaves.II_Approval_status', 'Rejected')
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.II_Approval_leave.rejected', compact('leaves'));
        }

    // II_Approval Leave  End

    // III_Approval Leave  Start

    public function III_Approval_pending()
    {
        $loggedUser = auth()->user();
        $employee = DB::table('employees')->where('id', $loggedUser->id)->first();
        if (!$employee && !empty($loggedUser->username)) {
            $employee = DB::table('employees')->where('staff_id', $loggedUser->username)->first();
            }
        $empId = $employee ? $employee->id : $loggedUser->id;

        $query = DB::table('leaves')
            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title'
            )
            ->whereIn('leaves.status', ['Pending']);

        if ($loggedUser->role_users_id != 1 && $loggedUser->role_users_id != 3) {
            $query->where('leaves.III_Approved_by', $empId);
            }
        if ($empId) {
            $query->where('leaves.employee_id', '!=', $empId);
            }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();


        return view('timesheet.leave.III_Approval_leave.index', compact('leaves'));
        }

    public function III_Approval_edit($id)
    {

        $leave = DB::table('leaves')->where('id', $id)->first();
        $employees = Employee::select('id', 'first_name', 'last_name')->where('is_active', 1)->get();

        return view('timesheet.leave.III_Approval_leave.edit', compact('leave', 'employees'));
        }
    public function III_Approval_update(Request $request, $id)
    {

        $request->validate([
            'III_Approval_status' => 'required',
            'III_Approval_comment' => 'required',
            'forwarded_to' => 'required',
        ]);

        $updateData = [

            'III_Approval_status' => $request->III_Approval_status,
            'III_Approval_approved_date' => null,
            'III_Approval_rejected_date' => null,
        ];

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'Authority');
        $adminId = $this->getVCEmployeeId($loggedUser);
        $leave_data = DB::table('leaves')->where('id', $id)->first();

        $updateData['III_Approved_by'] = $adminId;

        if ($request->III_Approval_status == "Rejected") {
            $currentTime = now()->format('d-m-Y h:i A');
            $remarksText = trim((string)($request->III_Approval_comment ?: ''));
            $newCommentEntry = "[{$currentTime    } - Rejected by {$adminName    }]: " . ($remarksText ?: 'No remarks provided');
            $existingComment = trim((string)($leave_data->I_Approval_comment ?? ''));
            $updatedComment = !empty($existingComment)
                ? $existingComment . "\n----------------------------------------\n" . $newCommentEntry
                : $newCommentEntry;

            $updateData['III_Approval_rejected_date'] = now();
            $updateData['III_Approval_comment'] = $request->III_Approval_comment;

            $updateData['I_Approval_rejected_date'] = now();
            $updateData['I_Approval_comment'] = $updatedComment;
            $updateData['I_Approval_status'] = 'Rejected';

            $updateData['II_Approval_rejected_date'] = now();
            $updateData['II_Approval_approved_date'] = null;
            $updateData['II_Approval_comment'] = $request->III_Approval_comment;
            $updateData['II_Approval_status'] = 'Rejected';

            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            $updateData['status'] = 'Rejected';
            } elseif ($request->III_Approval_status == 'Approved') {

            $updateData['III_Approval_approved_date'] = now();
            $updateData['III_Approval_comment'] = $request->III_Approval_comment;
            $updateData['approved_by'] = $adminName;
            $updateData['action_date'] = now();
            $updateData['status'] = 'Approved';
            }

        DB::table('leaves')->where('id', $id)->update($updateData);
        $this->syncEmployeeRemainingLeaves($leave_data->employee_id);

        return redirect()->route('leaves.III_Approval_pending')->with('success', 'Leave updated successfully.');
        }

    public function III_Approval_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('leave_incoming', 'leaves.id', '=', 'leave_incoming.leave_id')
            ->leftjoin('leave_out_going', 'leaves.id', '=', 'leave_out_going.leave_id')


            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
                 'leave_incoming.id as incoming_id',
                'leave_out_going.id as outgoing_id'
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Pending', 'Approved'])
            ->where('leaves.I_Approval_status', 'Approved')
            ->where('leaves.II_Approval_status', 'Approved')
            ->where('leaves.III_Approval_status', 'Approved')
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.III_Approval_leave.approved', compact('leaves'));
        }
    public function III_Approval_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $leaves = DB::table('leaves')

            ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->join('leave_approval_authority', function ($join) {
                $join->on(DB::raw("FIND_IN_SET(leave_types.id, leave_approval_authority.leave_type)"), '>', DB::raw('0'));
                })
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')

            ->select(
                'leaves.*',
                'leave_types.leave_type',
                'employees.first_name',
                'employees.last_name',
                'employee_types.name as employee_types_name',
                'name_prefixes.prefix_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
            )
            // ->where('employees.department_id', $employee->department_id)
            ->whereIn('leaves.status', ['Rejected'])
            ->where('leaves.I_Approval_status', 'Rejected')
            ->where('leaves.II_Approval_status', 'Rejected')
            ->where('leaves.III_Approval_status', 'Rejected')
            // ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected')")
            ->where(function ($query) use ($employee) {
                $query->where('leave_approval_authority.I_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.II_authority', $employee->designation_id)
                    ->orWhere('leave_approval_authority.III_authority', $employee->designation_id);
                })
            ->orderBy('leaves.id', 'DESC')
            ->get();


        return view('timesheet.leave.III_Approval_leave.rejected', compact('leaves'));
        }

    // III_Approval Leave  End


    // out_going

    public function out_going($id)
    {
        $colleges = DB::table('colleges')->get();

        $leave = DB::table('leaves')->where('id', $id)->first();

        return view('timesheet.leave.out_going-leave.index', compact('leave', 'colleges'));
        }

    public function out_going_store(Request $request)
    {
        $validator = Validator::make(
            $request->only(

                'teaching_employee',
                'research_employee',
                'extension_employee',
                'other_employee',
                'comment',
                'leave_id',
            ),
            [

                'teaching_employee' => 'nullable',
                'research_employee' => 'nullable',
                'extension_employee' => 'nullable',
                'other_employee' => 'nullable',
                'comment' => 'nullable',
                'leave_id' => 'required|exists:leaves,id'
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
            }

        // Get leave details
        $leave = Leave::findOrFail($request->leave_id);

        $totalDays = $leave->total_days; // store in variable
        $data['total_days'] = $totalDays;

        // Prepare data
        $data = [
            'leave_id'           => $request->leave_id,
            'leave_type_id'      => $leave->leave_type_id,

            'teaching_employee'  => $request->teaching_employee,
            'research_employee'  => $request->research_employee,
            'extension_employee' => $request->extension_employee,
            'other_employee'     => $request->other_employee,
            'comment'            => $request->comment,
            'total_days'            => $totalDays,
        ];



        // ✅ Insert or Update (one record per leave_id)
        DB::table('leave_out_going')->updateOrInsert(
            ['leave_id' => $request->leave_id], // unique key
            $data
        );

        $out_going_data = DB::table('leave_out_going')->where('leave_id', $request->leave_id)->first();
        // ✅ Calculate total days from joining_date to leave end_date

        try {
            $this->out_goingemployeeLeaveTypeDataManage($out_going_data, $leave->employee_id, true);
            } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()]);
            }

        return redirect()->route('leaves.index')->with('success', 'Leave updated successfully.');
        }

    public function out_going_view($id)
    {
        $data = DB::table('leave_out_going')
            ->leftJoin('leave_types', 'leave_out_going.leave_type_id', '=', 'leave_types.id')

            // Teaching employee
            ->leftJoin('employees as teaching_emp', 'leave_out_going.teaching_employee', '=', 'teaching_emp.id')
            ->leftJoin('name_prefixes as teaching_prefix', 'teaching_emp.prefix_id', '=', 'teaching_prefix.id')

            // Research employee
            ->leftJoin('employees as research_emp', 'leave_out_going.research_employee', '=', 'research_emp.id')
            ->leftJoin('name_prefixes as research_prefix', 'research_emp.prefix_id', '=', 'research_prefix.id')

            // Extension employee
            ->leftJoin('employees as extension_emp', 'leave_out_going.extension_employee', '=', 'extension_emp.id')
            ->leftJoin('name_prefixes as extension_prefix', 'extension_emp.prefix_id', '=', 'extension_prefix.id')

            // Other employee
            ->leftJoin('employees as other_emp', 'leave_out_going.other_employee', '=', 'other_emp.id')
            ->leftJoin('name_prefixes as other_prefix', 'other_emp.prefix_id', '=', 'other_prefix.id')

            ->leftjoin('leaves', 'leave_out_going.leave_id', '=', 'leaves.id')
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')

            ->select(
                'leave_out_going.*',
                'leave_types.leave_type as leave_type_name',

                DB::raw("CONCAT(
                    COALESCE(teaching_prefix.prefix_name, ''), ' ',
                    teaching_emp.first_name, ' ',
                    teaching_emp.last_name
                ) as teaching_employee_name"),

                DB::raw("CONCAT(
                    COALESCE(research_prefix.prefix_name, ''), ' ',
                    research_emp.first_name, ' ',
                    research_emp.last_name
                ) as research_employee_name"),

                DB::raw("CONCAT(
                    COALESCE(extension_prefix.prefix_name, ''), ' ',
                    extension_emp.first_name, ' ',
                    extension_emp.last_name
                ) as extension_employee_name"),

                DB::raw("CONCAT(
                    COALESCE(other_prefix.prefix_name, ''), ' ',
                    other_emp.first_name, ' ',
                    other_emp.last_name
                ) as other_employee_name"),

                DB::raw("CONCAT(
                    COALESCE(name_prefixes.prefix_name, ''), ' ',
                    employees.first_name, ' ',
                    employees.last_name
                ) as employees_name"),

                'employee_types.name as employee_types_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
                'leaves.start_date',
                'leaves.end_date',

            )
            ->where('leave_out_going.leave_id', $id)
            ->first();

        return view('timesheet.leave.out_going-leave.view', compact('data'));
        }

    private function out_goingemployeeLeaveTypeDataManage($leave_data, $employee_id, $isRestore)
    {

        $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
        $dataLeaveType = [];
        if ($employeeLeaveTypeDetail) {
            $leaveTypeUnserialize = unserialize($employeeLeaveTypeDetail->leave_type_detail);

            //Find the specific leave type from the serilize data from database & compare
            foreach ($leaveTypeUnserialize as $key => $itemArr) {
                if (in_array($leave_data->leave_type_id, $itemArr)) { //leave_type = leave_type_id
                    // if ($leave_data->total_days > $itemArr['remaining_allocated_day']) {
                    //     throw new Exception('Allocated quota for this leave type is less then requested total days');
                    //     }
                    if ($isRestore === true) {
                        $dataLeaveType[$key]['remaining_allocated_day'] = $itemArr['remaining_allocated_day'] - $leave_data->total_days;
                        }
                    } else {
                    $dataLeaveType[$key]['remaining_allocated_day'] = $itemArr['remaining_allocated_day'];
                    }
                $dataLeaveType[$key]['leave_type_id'] = $itemArr['leave_type_id'];
                $dataLeaveType[$key]['leave_type'] = $itemArr['leave_type'];
                $dataLeaveType[$key]['allocated_day'] = $itemArr['allocated_day'];
                }
            }

        if (!empty($dataLeaveType)) {
            EmployeeLeaveTypeDetail::updateOrCreate(
                ['employee_id' => $employee_id],
                ['leave_type_detail' => serialize($dataLeaveType)]
            );
            }
        }

    // incoming

    public function incoming($id)
    {
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as full_name")
            )
            ->get();

        $leave = DB::table('leaves')->where('id', $id)->first();

        return view('timesheet.leave.incoming-leave.index', compact('leave', 'employees'));
        }

    public function incoming_store(Request $request)
    {
        $validator = Validator::make(
            $request->only(
                'joining_date',
                'comment',
                'leave_id',
            ),
            [
                'joining_date' => 'required|date',
                'comment'      => 'nullable',
                'leave_id'     => 'required|exists:leaves,id'
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
            }

        // Get leave details
        $leave        = Leave::findOrFail($request->leave_id);
        $requestEnd   = new DateTime($leave->leave_return_date);
        $joiningDate  = new DateTime($request->joining_date);

        $balanceDays  = 0;
        $extraDays    = 0;

        if ($joiningDate <= $requestEnd) {

            // Employee जल्दी या time पर आ गया → बचे हुए दिन निकालो
            $interval    = $joiningDate->diff($requestEnd);
            $balanceDays = $interval->days;

            } else {

            // Employee late आया → extra days निकालो
            $interval   = $requestEnd->diff($joiningDate);
            $extraDays  = $interval->days;

            }

        // Prepare data
        $data = [
            'leave_id'      => $request->leave_id,
            'leave_type_id'      => $leave->leave_type_id,
            'joining_date'  => $request->joining_date,
            'comment'       => $request->comment,
            'balance_days'  => $balanceDays,
            'extra_days'    => $extraDays,
        ];


        // Insert or Update (one record per leave_id)
        DB::table('leave_incoming')->updateOrInsert(
            ['leave_id' => $request->leave_id],
            $data
        );

        $incoming_data = DB::table('leave_incoming')->where('leave_id', $request->leave_id)->first();

        try {
            $this->incomingemployeeLeaveTypeDataManage($incoming_data, $leave->employee_id, true);
            } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()]);
            }


        return redirect()->route('leaves.index')->with('success', 'Leave Incoming saved successfully.');
        }

    public function incoming_view($id)
    {
        $data = DB::table('leave_incoming')
            ->leftJoin('leave_types', 'leave_incoming.leave_type_id', '=', 'leave_types.id')
            ->leftjoin('leaves', 'leave_incoming.leave_id', '=', 'leaves.id')
            ->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->select(
                'leave_incoming.*',
                'leave_types.leave_type as leave_type_name',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'employee_types.name as employee_types_name',
                'designations.designation_name',
                'colleges.name as college_name',
                'departments.department_name',
                'statuses.status_title',
                'leaves.start_date',
                'leaves.end_date',
            )
            ->where('leave_incoming.leave_id', $id)
            ->first();

        return view('timesheet.leave.incoming-leave.view', compact('data'));
        }



    private function incomingemployeeLeaveTypeDataManage($leave_data, $employee_id, $isRestore)
    {
        $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
        $dataLeaveType = [];

        if ($employeeLeaveTypeDetail) {
            $leaveTypeUnserialize = unserialize($employeeLeaveTypeDetail->leave_type_detail);

            foreach ($leaveTypeUnserialize as $key => $itemArr) {
                if ($leave_data->leave_type_id == $itemArr['leave_type_id']) {

                    // ✅ अगर employee time से पहले आया (balance_days > 0)
                    if (!empty($leave_data->balance_days) && $leave_data->balance_days > 0) {
                        // बचे हुए दिन restore कर दो
                        $dataLeaveType[$key]['remaining_allocated_day'] =
                            $itemArr['remaining_allocated_day'] + $leave_data->balance_days;
                        }

                    // ✅ अगर employee late आया (extra_days > 0)
                    elseif (!empty($leave_data->extra_days) && $leave_data->extra_days > 0) {
                        // quota से और काटना पड़ेगा
                        if ($leave_data->extra_days > $itemArr['remaining_allocated_day']) {
                            throw new Exception('No sufficient leave quota for late joining extra days');
                            }
                        $dataLeaveType[$key]['remaining_allocated_day'] =
                            $itemArr['remaining_allocated_day'] - $leave_data->extra_days;
                        }
                    } else {
                    // बाकी leave types वही रहने दो
                    $dataLeaveType[$key]['remaining_allocated_day'] = $itemArr['remaining_allocated_day'];
                    }

                // common fields
                $dataLeaveType[$key]['leave_type_id'] = $itemArr['leave_type_id'];
                $dataLeaveType[$key]['leave_type'] = $itemArr['leave_type'];
                $dataLeaveType[$key]['allocated_day'] = $itemArr['allocated_day'];
                }
            }

        if (!empty($dataLeaveType)) {
            EmployeeLeaveTypeDetail::updateOrCreate(
                ['employee_id' => $employee_id],
                ['leave_type_detail' => serialize($dataLeaveType)]
            );
            }
        }


    public function getDepartments($college_id)
    {
        $departments = Department::where('college_id', $college_id)->get(['id', 'department_name']);
        return response()->json($departments);
        }

    // Get employees by department
    public function getEmployees($department_id)
    {
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.department_id', $department_id)
            ->select(
                'employees.id',
                DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name,''), ' ', employees.first_name, ' ', employees.last_name) as full_name")
            )
            ->get();

        return response()->json($employees);
        }

    // private function employeeLeaveTypeDataManage($leave_data, $employee_id, $isRestore)
    // {

    //     $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
    //     $dataLeaveType = [];
    //     if ($employeeLeaveTypeDetail) {
    //         $leaveTypeUnserialize = unserialize($employeeLeaveTypeDetail->leave_type_detail);

    //         //Find the specific leave type from the serilize data from database & compare
    //         foreach ($leaveTypeUnserialize as $key => $itemArr) {
    //             if (in_array($leave_data->leave_type_id, $itemArr)) { //leave_type = leave_type_id
    //                 if ($leave_data->total_days > $itemArr['remaining_allocated_day']) {
    //                     throw new Exception('Allocated quota for this leave type is less then requested total days');
    //                     }
    //                 if ($isRestore === true) {
    //                     $dataLeaveType[$key]['remaining_allocated_day'] = $itemArr['remaining_allocated_day'] - $leave_data->total_days;
    //                     }
    //                 } else {
    //                 $dataLeaveType[$key]['remaining_allocated_day'] = $itemArr['remaining_allocated_day'];
    //                 }
    //             $dataLeaveType[$key]['leave_type_id'] = $itemArr['leave_type_id'];
    //             $dataLeaveType[$key]['leave_type'] = $itemArr['leave_type'];
    //             $dataLeaveType[$key]['allocated_day'] = $itemArr['allocated_day'];
    //             }
    //         }

    //     if (!empty($dataLeaveType)) {
    //         EmployeeLeaveTypeDetail::updateOrCreate(
    //             ['employee_id' => $employee_id],
    //             ['leave_type_detail' => serialize($dataLeaveType)]
    //         );
    //         }
    //     }

    
// =========================================================================
    // LEAVE BALANCE RESTORATION ON CANCELLATION
    // =========================================================================
    public function cancelledEmployeeLeaveTypeDataManage($leave_data, $employee_id, $isRestore = true)
    {
        $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee_id)->first();
        if (!$employeeLeaveTypeDetail || empty($employeeLeaveTypeDetail->leave_type_detail)) {
            return;
        }

        try {
            $leaveTypeUnserialize = @unserialize($employeeLeaveTypeDetail->leave_type_detail);
            if (!is_array($leaveTypeUnserialize)) {
                return;
            }

            $dataLeaveType = [];
            foreach ($leaveTypeUnserialize as $key => $itemArr) {
                if (($leave_data->leave_type_id ?? 0) == ($itemArr['leave_type_id'] ?? null)) {
                    if ($isRestore) {
                        $remaining = floatval($itemArr['remaining_allocated_day'] ?? 0) + floatval($leave_data->total_days ?? 0);
                        $itemArr['remaining_allocated_day'] = $remaining;
                    }
                }
                $dataLeaveType[$key] = $itemArr;
            }

            EmployeeLeaveTypeDetail::updateOrCreate(
                ['employee_id' => $employee_id],
                ['leave_type_detail' => serialize($dataLeaveType)]
            );
        } catch (\Exception $e) {
            \Log::warning('Leave balance restore warning: ' . $e->getMessage());
        }
    }

    // =========================================================================
    // HOD LEAVE CANCELLATION
    // =========================================================================
    public function hod_cancellation_pending()
    {
        $loggedUser = auth()->user();
        $employee_data = DB::table('employees')->where('id', $loggedUser->id)->first();
        if (!$employee_data && !empty($loggedUser->username)) {
            $employee_data = DB::table('employees')->where('staff_id', $loggedUser->username)->first();
        }
        $empId = $employee_data ? $employee_data->id : $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where(function($q) {
                $q->where('leaves.leave_cancellation_status', 'Pending')
                  ->orWhere('leaves.cancellation_status', 'Pending');
            })
            ->whereNull('leaves.hod_cancellation_status');

        if (!$isAdmin) {
            $hodRecord = DB::table('leave_hod_approval_authority')->where('hod_employee_id', $empId)->first();
            if ($hodRecord && !empty($hodRecord->hod_department_id)) {
                $deptIds = array_filter(explode(',', $hodRecord->hod_department_id));
                $query->whereIn('leaves.department_id', $deptIds);
            } else {
                $query->where('leaves.I_Approved_by', $empId);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.hod_cancellation_leave.index', compact('leaves'));
    }

    public function hod_cancellation_edit($id)
    {
        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->route('leaves.hod_cancellation_pending')->with('error', 'Leave record not found.');
        }
        return view('timesheet.leave.hod_cancellation_leave.edit', compact('leave'));
    }

    public function hod_cancellation_update(Request $request, $id)
    {
        $request->validate([
            'hod_cancellation_status' => 'required',
            'hod_cancellation_comment' => 'nullable|string',
        ]);

        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->back()->with('error', 'Leave record not found.');
        }

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'HOD');
        $timeWithAmPm = now()->format('d-m-Y h:i A');
        $comment = $request->hod_cancellation_comment ?: 'No comment';
        $status = $request->hod_cancellation_status;

        $updateData = [
            'hod_cancellation_approved_by' => $loggedUser ? $loggedUser->id : null,
        ];

        if ($status === 'Rejected') {
            $updateData['hod_cancellation_status'] = 'Rejected';
            $updateData['hod_cancellation_rejected_date'] = now();
            $updateData['hod_cancellation_rejected_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['leave_cancellation_status'] = 'Rejected';
            $updateData['cancellation_status'] = 'Rejected';
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation rejected by HOD ({$adminName}). Remarks: {$comment}");
        } else {
            // Forwarded to Registrar / Approved by HOD
            $updateData['hod_cancellation_status'] = 'Forward to Registrar';
            $updateData['hod_cancellation_approved_date'] = now();
            $updateData['hod_cancellation_approved_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['registrar_cancellation_status'] = null;
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation forwarded to Registrar by HOD ({$adminName}). Remarks: {$comment}");
        }

        DB::table('leaves')->where('id', $id)->update($updateData);

        return redirect()->route('leaves.hod_cancellation_pending')->with('success', 'Leave cancellation updated successfully.');
    }

    public function hod_cancellation_approved()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->whereIn('leaves.hod_cancellation_status', ['Approved', 'Forward to Registrar']);

        if (!$isAdmin) {
            $hodRecord = DB::table('leave_hod_approval_authority')->where('hod_employee_id', $empId)->first();
            if ($hodRecord && !empty($hodRecord->hod_department_id)) {
                $deptIds = array_filter(explode(',', $hodRecord->hod_department_id));
                $query->whereIn('leaves.department_id', $deptIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.hod_cancellation_leave.approved', compact('leaves'));
    }

    public function hod_cancellation_rejected()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where('leaves.hod_cancellation_status', 'Rejected');

        if (!$isAdmin) {
            $hodRecord = DB::table('leave_hod_approval_authority')->where('hod_employee_id', $empId)->first();
            if ($hodRecord && !empty($hodRecord->hod_department_id)) {
                $deptIds = array_filter(explode(',', $hodRecord->hod_department_id));
                $query->whereIn('leaves.department_id', $deptIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.hod_cancellation_leave.rejected', compact('leaves'));
    }

    // =========================================================================
    // REGISTRAR LEAVE CANCELLATION
    // =========================================================================
    public function registrar_cancellation_pending()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where(function($q) {
                $q->where('leaves.leave_cancellation_status', 'Pending')
                  ->orWhere('leaves.cancellation_status', 'Pending');
            })
            ->whereIn('leaves.hod_cancellation_status', ['Approved', 'Forward to Registrar'])
            ->whereNull('leaves.registrar_cancellation_status');

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_cancellation_leave.index', compact('leaves'));
    }

    public function registrar_cancellation_edit($id)
    {
        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->route('leaves.registrar_cancellation_pending')->with('error', 'Leave record not found.');
        }
        return view('timesheet.leave.registrar_cancellation_leave.edit', compact('leave'));
    }

    public function registrar_cancellation_update(Request $request, $id)
    {
        $request->validate([
            'registrar_cancellation_status' => 'required',
            'registrar_cancellation_comment' => 'nullable|string',
        ]);

        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->back()->with('error', 'Leave record not found.');
        }

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'Registrar');
        $timeWithAmPm = now()->format('d-m-Y h:i A');
        $comment = $request->registrar_cancellation_comment ?: 'No comment';
        $status = $request->registrar_cancellation_status;

        $updateData = [
            'registrar_cancellation_approved_by' => $loggedUser ? $loggedUser->id : null,
        ];

        if ($status === 'Rejected') {
            $updateData['registrar_cancellation_status'] = 'Rejected';
            $updateData['registrar_cancellation_rejected_date'] = now();
            $updateData['registrar_cancellation_rejected_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['leave_cancellation_status'] = 'Rejected';
            $updateData['cancellation_status'] = 'Rejected';
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation rejected by Registrar ({$adminName}). Remarks: {$comment}");
        } elseif ($status === 'Forward to VC') {
            $updateData['registrar_cancellation_status'] = 'Forward to VC';
            $updateData['registrar_cancellation_approved_date'] = now();
            $updateData['registrar_cancellation_approved_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['vc_cancellation_status'] = null;
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation forwarded to VC by Registrar ({$adminName}). Remarks: {$comment}");
        } elseif ($status === 'Approved') {
            $updateData['registrar_cancellation_status'] = 'Approved';
            $updateData['leave_cancellation_status'] = 'Approved';
            $updateData['cancellation_status'] = 'Approved';
            $updateData['status'] = 'Cancelled';
            $updateData['is_cancellation'] = 1;
            $updateData['registrar_cancellation_approved_date'] = now();
            $updateData['registrar_cancellation_approved_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation approved by Registrar ({$adminName}). Leave Cancelled. Remarks: {$comment}");

            $this->cancelledEmployeeLeaveTypeDataManage($leave, $leave->employee_id, true);
        }

        DB::table('leaves')->where('id', $id)->update($updateData);

        return redirect()->route('leaves.registrar_cancellation_pending')->with('success', 'Leave cancellation updated successfully.');
    }

    public function registrar_cancellation_approved()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->whereIn('leaves.registrar_cancellation_status', ['Approved', 'Forward to VC']);

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_cancellation_leave.approved', compact('leaves'));
    }

    public function registrar_cancellation_rejected()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where('leaves.registrar_cancellation_status', 'Rejected');

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_cancellation_leave.rejected', compact('leaves'));
    }

    // =========================================================================
    // VC LEAVE CANCELLATION
    // =========================================================================
    public function vc_cancellation_pending()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where(function($q) {
                $q->where('leaves.leave_cancellation_status', 'Pending')
                  ->orWhere('leaves.cancellation_status', 'Pending');
            })
            ->where(function($q) {
                $q->where('leaves.registrar_cancellation_status', 'Forward to VC')
                  ->orWhere('leaves.dean_cancellation_status', 'Forward to VC')
                  ->orWhere('leaves.cpo_cancellation_status', 'Forward to VC')
                  ->orWhere(function($sub) {
                      $sub->whereNull('leaves.registrar_cancellation_status')
                          ->whereIn('leaves.hod_cancellation_status', ['Approved', 'Forward to Registrar']);
                  });
            })
            ->whereNull('leaves.vc_cancellation_status');

        if (!$isAdmin) {
            $vcRecord = DB::table('leave_vc_approval_authority')->where('vc_employee_id', $empId)->first();
            if ($vcRecord && !empty($vcRecord->vc_college_id)) {
                $collIds = array_filter(explode(',', $vcRecord->vc_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.vc_cancellation_leave.index', compact('leaves'));
    }

    public function vc_cancellation_edit($id)
    {
        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->route('leaves.vc_cancellation_pending')->with('error', 'Leave record not found.');
        }
        return view('timesheet.leave.vc_cancellation_leave.edit', compact('leave'));
    }

    public function vc_cancellation_update(Request $request, $id)
    {
        $request->validate([
            'vc_cancellation_status' => 'required',
            'vc_cancellation_comment' => 'nullable|string',
        ]);

        $leave = DB::table('leaves')->where('id', $id)->first();
        if (!$leave) {
            return redirect()->back()->with('error', 'Leave record not found.');
        }

        $loggedUser = auth()->user();
        $adminName = $this->getAuthorityIdentifier($loggedUser, 'VC');
        $timeWithAmPm = now()->format('d-m-Y h:i A');
        $comment = $request->vc_cancellation_comment ?: 'No comment';
        $status = $request->vc_cancellation_status;

        $updateData = [
            'vc_cancellation_approved_by' => $loggedUser ? $loggedUser->id : null,
        ];

        if ($status === 'Rejected') {
            $updateData['vc_cancellation_status'] = 'Rejected';
            $updateData['vc_cancellation_rejected_date'] = now();
            $updateData['vc_cancellation_rejected_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['leave_cancellation_status'] = 'Rejected';
            $updateData['cancellation_status'] = 'Rejected';
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation rejected by VC ({$adminName}). Remarks: {$comment}");
        } elseif ($status === 'Approved') {
            $updateData['vc_cancellation_status'] = 'Approved';
            $updateData['leave_cancellation_status'] = 'Approved';
            $updateData['cancellation_status'] = 'Approved';
            $updateData['status'] = 'Cancelled';
            $updateData['is_cancellation'] = 1;
            $updateData['vc_cancellation_approved_date'] = now();
            $updateData['vc_cancellation_approved_comment'] = $timeWithAmPm . ' - ' . $comment;
            $updateData['action_history_log'] = trim(($leave->action_history_log ?? '') . "\n[{$timeWithAmPm}] Cancellation approved by Vice Chancellor (VC) ({$adminName}). Leave Cancelled. Remarks: {$comment}");

            $this->cancelledEmployeeLeaveTypeDataManage($leave, $leave->employee_id, true);
        }

        DB::table('leaves')->where('id', $id)->update($updateData);

        return redirect()->route('leaves.vc_cancellation_pending')->with('success', 'Leave cancellation updated successfully.');
    }

    public function vc_cancellation_approved()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where('leaves.vc_cancellation_status', 'Approved');

        if (!$isAdmin) {
            $vcRecord = DB::table('leave_vc_approval_authority')->where('vc_employee_id', $empId)->first();
            if ($vcRecord && !empty($vcRecord->vc_college_id)) {
                $collIds = array_filter(explode(',', $vcRecord->vc_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.vc_cancellation_leave.approved', compact('leaves'));
    }

    public function vc_cancellation_rejected()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where('leaves.vc_cancellation_status', 'Rejected');

        if (!$isAdmin) {
            $vcRecord = DB::table('leave_vc_approval_authority')->where('vc_employee_id', $empId)->first();
            if ($vcRecord && !empty($vcRecord->vc_college_id)) {
                $collIds = array_filter(explode(',', $vcRecord->vc_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.vc_cancellation_leave.rejected', compact('leaves'));
    }

    // =========================================================================
    // ALIASES FOR APPROVAL / DEAN / CPO ROUTES TO PREVENT METHOD NOT FOUND
    // =========================================================================
    public function hod_Approval_pending() { return $this->I_Approval_pending(); }
    public function hod_Approval_edit($id) { return $this->I_Approval_edit($id); }
    public function hod_Approval_update(Request $request, $id) { return $this->I_Approval_update($request, $id); }
    public function hod_Approval_approved() { return $this->I_Approval_approved(); }
    public function hod_Approval_rejected() { return $this->I_Approval_rejected(); }

    public function registrar_Approval_pending()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->whereIn('leaves.status', ['Pending'])
            ->where(function($q) {
                $q->whereIn('leaves.I_Approval_status', ['Approved', 'Forwarded', 'Forward to Registrar'])
                  ->orWhere(function($sub) {
                      $sub->whereNull('leaves.I_Approval_status')
                          ->whereNotNull('leaves.II_Approval_status');
                  });
            })
            ->where(function($q) {
                $q->whereNull('leaves.II_Approval_status')
                  ->orWhere('leaves.II_Approval_status', 'Pending');
            });

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_Approval_leave.index', compact('leaves'));
    }

    public function registrar_Approval_edit($id)
    {
        $leave = leave::findOrFail($id);
        $employees = DB::table('employees')->where('is_active', 1)->get();
        $departments = department::select('id', 'department_name')->get();
        return view('timesheet.leave.registrar_Approval_leave.edit', compact('leave', 'employees', 'departments'));
    }

    public function registrar_Approval_update(Request $request, $id)
    {
        $this->II_Approval_update($request, $id);
        return redirect()->route('leaves.registrar_Approval_pending')->with('success', 'Leave updated successfully.');
    }

    public function registrar_Approval_approved()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where(function($q) {
                $q->where('leaves.II_Approval_status', 'Approved')
                  ->orWhere('leaves.registrar_Approval_status', 'Approved')
                  ->orWhere('leaves.II_Approval_status', 'Forward to VC')
                  ->orWhere('leaves.II_Approval_status', 'Forward to CPO');
            });

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_Approval_leave.approved', compact('leaves'));
    }

    public function registrar_Approval_rejected()
    {
        $loggedUser = auth()->user();
        $empId = $loggedUser->id;
        $isAdmin = in_array($loggedUser->role_users_id ?? 0, [1, 3]);

        $query = leave::leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
            ->leftJoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
            ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
            ->select(
                'leaves.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_types.name as employee_category_name',
                'statuses.status_title as nature_of_employment_name',
                'leave_types.leave_type as leave_type_name'
            )
            ->where(function($q) {
                $q->where('leaves.II_Approval_status', 'Rejected')
                  ->orWhere('leaves.registrar_Approval_status', 'Rejected');
            });

        if (!$isAdmin) {
            $regRecord = DB::table('leave_registrar_approval_authority')->where('registrar_employee_id', $empId)->first();
            if ($regRecord && !empty($regRecord->registrar_college_id)) {
                $collIds = array_filter(explode(',', $regRecord->registrar_college_id));
                $query->whereIn('leaves.college_id', $collIds);
            }
        }

        $leaves = $query->orderBy('leaves.id', 'DESC')->get();

        return view('timesheet.leave.registrar_Approval_leave.rejected', compact('leaves'));
    }

    public function vc_Approval_pending() { return $this->III_Approval_pending(); }
    public function vc_Approval_edit($id) { return $this->III_Approval_edit($id); }
    public function vc_Approval_update(Request $request, $id) { return $this->III_Approval_update($request, $id); }
    public function vc_Approval_approved() { return $this->III_Approval_approved(); }
    public function vc_Approval_rejected() { return $this->III_Approval_rejected(); }

    public function dean_cancellation_pending() { return $this->hod_cancellation_pending(); }
    public function dean_cancellation_edit($id) { return $this->hod_cancellation_edit($id); }
    public function dean_cancellation_update(Request $request, $id) { return $this->hod_cancellation_update($request, $id); }
    public function dean_cancellation_approved() { return $this->hod_cancellation_approved(); }
    public function dean_cancellation_rejected() { return $this->hod_cancellation_rejected(); }

    public function cpo_cancellation_pending() { return $this->registrar_cancellation_pending(); }
    public function cpo_cancellation_edit($id) { return $this->registrar_cancellation_edit($id); }
    public function cpo_cancellation_update(Request $request, $id) { return $this->registrar_cancellation_update($request, $id); }
    public function cpo_cancellation_approved() { return $this->registrar_cancellation_approved(); }
    public function cpo_cancellation_rejected() { return $this->registrar_cancellation_rejected(); }

    public function dean_Approval_pending() { return $this->I_Approval_pending(); }
    public function dean_Approval_edit($id) { return $this->I_Approval_edit($id); }
    public function dean_Approval_update(Request $request, $id) { return $this->I_Approval_update($request, $id); }
    public function dean_Approval_approved() { return $this->I_Approval_approved(); }
    public function dean_Approval_rejected() { return $this->I_Approval_rejected(); }

    public function cpo_Approval_pending() { return $this->II_Approval_pending(); }
    public function cpo_Approval_edit($id) { return $this->II_Approval_edit($id); }
    public function cpo_Approval_update(Request $request, $id) { return $this->II_Approval_update($request, $id); }
    public function cpo_Approval_approved() { return $this->II_Approval_approved(); }
    public function cpo_Approval_rejected() { return $this->II_Approval_rejected(); }

    public function cancellation_status($id)
    {
        $leave = leave::with([
            'college',
            'department',
            'LeaveType',
            'employee.designation',
            'employee.employeeType',
            'employee.status'
        ])->findOrFail($id);

        $leave->college_name = $leave->college->name ?? '';
        $leave->department_name = $leave->department->department_name ?? '';
        $leave->leave_type_name = $leave->LeaveType->leave_type ?? '';
        $leave->designation_name = $leave->employee?->designation?->designation_name ?? '';
        $leave->employee_category_name = $leave->employee?->employeeType?->name ?? '';
        $leave->nature_of_employment_name = $leave->employee?->status?->status_title ?? '';

        if (!empty($leave->replacement_during_leave)) {
            $rep = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as rep_name"))
                ->where('employees.id', $leave->replacement_during_leave)
                ->first();
            $leave->replacement_employee_name = $rep->rep_name ?? '';
        }

        if (!empty($leave->reporting_designation_employee_id)) {
            $repDes = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as rep_name"))
                ->where('employees.id', $leave->reporting_designation_employee_id)
                ->first();
            $leave->reporting_employee_names = $repDes->rep_name ?? '';
        }

        $restInfo = $this->getEmployeeLeaveRestDays($leave->employee_id, $leave->leave_type_id);

        return view('timesheet.leave.cancellation_status', compact('leave', 'restInfo'));
    }

    public function approval_status($id)
    {
        $leave = leave::with([
            'college',
            'department',
            'LeaveType',
            'employee.designation',
            'employee.employeeType',
            'employee.status'
        ])->findOrFail($id);

        $leave->college_name = $leave->college->name ?? '';
        $leave->department_name = $leave->department->department_name ?? '';
        $leave->leave_type_name = $leave->LeaveType->leave_type ?? '';
        $leave->designation_name = $leave->employee?->designation?->designation_name ?? '';
        $leave->employee_category_name = $leave->employee?->employeeType?->name ?? '';
        $leave->nature_of_employment_name = $leave->employee?->status?->status_title ?? '';

        if (!empty($leave->replacement_during_leave)) {
            $rep = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as rep_name"))
                ->where('employees.id', $leave->replacement_during_leave)
                ->first();
            $leave->replacement_employee_name = $rep->rep_name ?? '';
        }

        if (!empty($leave->reporting_designation_employee_id)) {
            $repDes = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(DB::raw("TRIM(CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', COALESCE(employees.first_name, ''), ' ', COALESCE(employees.last_name, ''))) as rep_name"))
                ->where('employees.id', $leave->reporting_designation_employee_id)
                ->first();
            $leave->reporting_employee_names = $repDes->rep_name ?? '';
        }

        $restInfo = $this->getEmployeeLeaveRestDays($leave->employee_id, $leave->leave_type_id);

        return view('timesheet.leave.approval_status', compact('leave', 'restInfo'));
    }
}