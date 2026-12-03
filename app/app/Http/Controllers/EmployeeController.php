<?php

namespace App\Http\Controllers;

use App\Models\company;
use App\Models\department;
use App\Models\designation;
use App\Models\DocumentType;
use App\Models\Employee;
use App\Models\College;
use App\Http\traits\LeaveTypeDataManageTrait;
use App\Imports\UsersImport;
use App\Models\Category;
use App\Models\EmployeeCertificateAttest;
use App\Models\GradePay;
use App\Models\Gradepayvalue;
use App\Models\NamePrefix;
use App\Models\EmployeeType;
use App\Models\FamilyRelation;
use App\Models\office_shift;
use App\Models\QualificationEducationLevel;
use App\Models\QualificationLanguage;
use App\Models\QualificationSkill;
use App\Models\status;
use App\Models\User;
use App\Models\HouseType;
use App\Models\EmployeeIdCard;
use App\Models\EmployeeIdCardSetting;
use App\Models\EmployeeIdCardSignatory;
use App\Models\subCategory;
use App\Models\Discipline;
use App\Models\EmployeeLeaveTypeDetail;
use App\Models\EmployeeLeaveHistory;
use App\Models\leave;
use App\Models\Payslip;
use App\Models\SupportTicket;
use Barryvdh\DomPDF\Facade\Pdf as PDF;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Facades\Excel;
use Maatwebsite\Excel\Validators\ValidationException;
use Spatie\Permission\Models\Role;
use Throwable;
use Carbon\Carbon;

class EmployeeController extends Controller
{
    use LeaveTypeDataManageTrait;

    /**
     * Helper function to sanitize and format dates to Y-m-d for database storage
     */
    protected function parseDateForStorage($dateValue)
    {
        if (empty($dateValue)) {
            return null;
        }

        $dateString = trim((string)$dateValue);

        if (in_array($dateString, ['0000-00-00', '0000-00-00 00:00:00', '-0001-11-30', '30-11--0001']) || str_contains($dateString, '-0001')) {
            return null;
        }

        $envFormat = env('Date_Format');
        if (!empty($envFormat)) {
            try {
                return Carbon::createFromFormat($envFormat, $dateString)->format('Y-m-d');
            } catch (\Throwable $e) {
                // Fallback to parse
            }
        }

        try {
            return Carbon::parse($dateString)->format('Y-m-d');
        } catch (\Throwable $e) {
            return null;
        }
    }

    protected function getEmployees($request, $currentDate)
    {
        if ($request->college_id || $request->department_id || $request->designation_id || $request->office_shift_id) {
            $baseQuery = Employee::with(
                'user:id,profile_photo,username,email,contact_no',
                'college:id,name',
                'department:id,department_name',
                'designation:id,designation_name',
                'officeShift:id,shift_name',
                'employeeType:id,name',
                'status:id,status_title'
            )
                ->where('is_active', 1)
                ->where(function ($query) use ($currentDate) {
                    $query->whereNull('exit_date')
                        ->orWhere('exit_date', '>=', $currentDate)
                        ->orWhere('exit_date', '0000-00-00');
                });

            if ($request->college_id) {
                $baseQuery->where('college_id', $request->college_id);
            }
            if ($request->department_id) {
                $baseQuery->where('department_id', $request->department_id);
            }
            if ($request->designation_id) {
                $baseQuery->where('designation_id', $request->designation_id);
            }
            if ($request->office_shift_id) {
                $baseQuery->where('office_shift_id', $request->office_shift_id);
            }

            $employees = $baseQuery->orderBy('college_id')->get();
        } else {
            if (auth()->user()->role_users_id == 3) {
                $employees = Employee::with('user:id,profile_photo,username,email,contact_no', 'college:id,name', 'department:id,department_name', 'designation:id,designation_name', 'officeShift:id,shift_name')
                    ->orderBy('college_id')
                    ->where('is_active', 1)
                    ->whereIn('college_id', explode(',', auth()->user()->college_id))
                    ->where(function ($query) use ($currentDate) {
                        $query->whereNull('exit_date')
                            ->orWhere('exit_date', '>=', $currentDate)
                            ->orWhere('exit_date', '0000-00-00');
                    })
                    ->get();
            } else {
                $employees = Employee::with('user:id,profile_photo,username,email,contact_no', 'college:id,name', 'department:id,department_name', 'designation:id,designation_name', 'officeShift:id,shift_name')
                    ->orderBy('college_id')
                    ->where('is_active', 1)
                    ->where(function ($query) use ($currentDate) {
                        $query->whereNull('exit_date')
                            ->orWhere('exit_date', '>=', $currentDate)
                            ->orWhere('exit_date', '0000-00-00');
                    })
                    ->get();
            }
        }

        return $employees;
    }

    protected function getRetiredEmployees($request)
    {
        $query = Employee::with(
            'user:id,profile_photo,username,email,contact_no',
            'college:id,name',
            'department:id,department_name',
            'designation:id,designation_name',
            'officeShift:id,shift_name',
            'employeeType:id,name',
            'status:id,status_title'
        )
            ->where(function ($employeeQuery) {
                $employeeQuery->where('is_active', '!=', 1)
                    ->orWhere(function ($dateQuery) {
                        $dateQuery->whereNotNull('exit_date')
                            ->where('exit_date', '!=', '0000-00-00')
                            ->whereDate('exit_date', '<', date('Y-m-d'));
                    });
            });

        if (auth()->user()->role_users_id == 3) {
            $query->whereIn('college_id', explode(',', auth()->user()->college_id));
        }

        foreach ([
            'college_id',
            'department_id',
            'designation_id',
            'office_shift_id',
        ] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->input($filter));
            }
        }

        return $query->orderBy('college_id')->get();
    }

    public function retired(Request $request)
    {
        if (!auth()->user()->can('view-details-employee') && auth()->user()->role_users_id != 3) {
            return response()->json(['success' => __('You are not authorized')], 403);
        }

        $retiredRequest = $request;
        $retiredRequest->merge(['retired' => true]);

        return $this->index($retiredRequest);
    }

    public function getDepartments($college)
    {
        $departments = Department::where('college_id', $college)->get();

        return response()->json([
            'departments' => $departments
        ]);
    }

    public function getDesignationsByFilter(Request $request)
    {
        $collegeId = $request->college_id;
        $departmentId = $request->department_id;

        $query = DB::table('designations')
            ->join('employees', 'designations.id', '=', 'employees.designation_id')
            ->select('designations.id', 'designations.designation_name')
            ->where('employees.is_active', 1)
            ->distinct();

        if (!empty($collegeId)) {
            $query->where('employees.college_id', $collegeId);
        }
        if (!empty($departmentId)) {
            $query->where('employees.department_id', $departmentId);
        }

        $designations = $query->orderBy('designations.designation_name')->get();

        if ($designations->isEmpty()) {
            $designations = DB::table('designations')
                ->where('status', 'Active')
                ->orWhereNull('status')
                ->select('id', 'designation_name')
                ->orderBy('designation_name')
                ->get();
        }

        return response()->json([
            'designations' => $designations
        ]);
    }

    public function getOfficeShiftsByFilter(Request $request)
    {
        $collegeId = $request->college_id;
        $departmentId = $request->department_id;
        $designationId = $request->designation_id;

        $query = DB::table('office_shifts')
            ->join('employees', 'office_shifts.id', '=', 'employees.office_shift_id')
            ->select('office_shifts.id', 'office_shifts.shift_name')
            ->where('employees.is_active', 1)
            ->distinct();

        if (!empty($collegeId)) {
            $query->where('employees.college_id', $collegeId);
        }
        if (!empty($departmentId)) {
            $query->where('employees.department_id', $departmentId);
        }
        if (!empty($designationId)) {
            $query->where('employees.designation_id', $designationId);
        }

        $shifts = $query->orderBy('office_shifts.shift_name')->get();

        if ($shifts->isEmpty()) {
            $shifts = DB::table('office_shifts')->select('id', 'shift_name')->orderBy('shift_name')->get();
        }

        return response()->json([
            'office_shifts' => $shifts
        ]);
    }

    public function index(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('view-details-employee') || auth()->user()->role_users_id == 3) {

            $roles = Role::where('is_active', 1)->select('id', 'name')->get();
            $currentDate = date('Y-m-d');
            $prefix = NamePrefix::orderBy('prefix_name', 'asc')->get();
            $employee_types = EmployeeType::all();
            $status = status::all();
            $office_shifts = office_shift::all();

            if (auth()->user()->role_users_id == 3) {
                $designations = designation::select('id', 'designation_name')->get();
                $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
                $departments = department::whereIn('college_id', explode(',', auth()->user()->college_id))->get();
            } else {
                $designations = designation::select('id', 'designation_name')->get();
                $colleges = College::all();
                $departments = department::all();
            }

            if (request()->ajax()) {

                $employees = $request->boolean('retired')
                    ? $this->getRetiredEmployees($request)
                    : $this->getEmployees($request, $currentDate);
                return datatables()->of($employees)
                    ->setRowId(function ($row) {
                        return $row->id;
                    })
                    ->addColumn('full_name', function ($employee) {
                        return $employee->namePrefix ? $employee->namePrefix->prefix_name . ' ' . $employee->name : $employee->name;
                    })
                    ->addColumn('name', function ($row) {
                        if ($row->user && !empty($row->user->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->user->profile_photo))) {
                            $url = asset('uploads/profile_photos/' . $row->user->profile_photo);
                        } else {
                            $url = asset('uploads/profile_photos/avatar.jpg');
                        }
                        $profile_photo = '<img src="' . $url . '" class="profile-photo avatar-img" style="width:40px; height:40px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.1);"/>';

                        $name = '<a href="' . route('employees.show', $row->id) . '" class="full_name">' . e($row->full_name) . '</a>';
                        $uid = e(strtoupper($row->user->username ?? $row->staff_id ?? 'N/A'));
                        $gender = e($row->gender ?? 'N/A');

                        return "<div class='employee-profile-cell'>
                                    <div class='employee-avatar'>" . $profile_photo . '</div>
                                    <div class="employee-profile-details">
                                        ' . $name . '
                                        <span class="employee-meta"><strong>UID:</strong> ' . $uid . '</span>
                                        <span class="employee-meta"><strong>Gender:</strong> ' . $gender . '</span>
                                    </div>
                                </div>';
                    })
                    ->addColumn('institute', function ($row) {
                        return '<div class="employee-institute-cell">
                                    <div><strong>College/Institute/University:</strong> ' . e($row->college->name ?? 'N/A') . '</div>
                                    <div><strong>Department:</strong> ' . e($row->department->department_name ?? 'N/A') . '</div>
                                    <div><strong>Designation:</strong> ' . e($row->designation->designation_name ?? 'N/A') . '</div>
                                </div>';
                    })
                    ->addColumn('contact', function ($row) {
                        $email = e($row->email ?? $row->user->email ?? 'N/A');
                        $phone = e($row->contact_no ?? $row->user->contact_no ?? 'N/A');
                        $whatsapp = e($row->whatsapp_id ?? '');
                        $whatsappLine = $whatsapp !== '' ? '<span><i class="fa fa-whatsapp"></i> ' . $whatsapp . '</span>' : '';

                        return '<div class="employee-contact-cell">
                                    <span><i class="fa fa-envelope"></i> ' . $email . '</span>
                                    <span><i class="fa fa-phone"></i> ' . $phone . '</span>
                                    ' . $whatsappLine . '
                                </div>';
                    })
                    ->addColumn('exit_details', function ($row) use ($request) {
                        if (!$request->boolean('retired')) {
                            return '';
                        }

                        $isTeaching = false;
                        if ($row->employeeType && stripos($row->employeeType->name, 'Teaching') !== false && stripos($row->employeeType->name, 'Non') === false) {
                            $isTeaching = true;
                        } elseif ($row->employee_type_id == 1) {
                            $isTeaching = true;
                        }

                        $statusTitle = $row->status ? strtolower(trim($row->status->status_title)) : '';
                        $isPermanent = (in_array($statusTitle, ['permanent', 'regular', 'pay-pension']) || in_array($row->status_id, [13, 14, 15, 16]));

                        $exitDate = !empty($row->exit_date) && !in_array($row->exit_date, ['0000-00-00', '-0001-11-30', '30-11--0001']) && !str_contains((string)$row->exit_date, '-0001')
                            ? date('d-m-Y', strtotime($row->exit_date))
                            : 'N/A';

                        $termEndDate = !empty($row->term_end_date) && !in_array($row->term_end_date, ['0000-00-00', '-0001-11-30', '30-11--0001']) && !str_contains((string)$row->term_end_date, '-0001')
                            ? date('d-m-Y', strtotime($row->term_end_date))
                            : null;

                        $nature = e($row->status->status_title ?? $row->employeeType->name ?? 'N/A');

                        if ($isTeaching && $isPermanent) {
                            $badge = '<span class="retired-status-badge retired"><i class="bi bi-flag-fill"></i> Retired</span>';
                            $dateLines = '<span><strong>Retirement Date:</strong> ' . e($exitDate) . '</span>';
                        } else {
                            $badge = '<span class="retired-status-badge term-completed"><i class="bi bi-clock-history"></i> Tenure Completed</span>';
                            $dateLines = '<span><strong>Exit Date:</strong> ' . e($exitDate) . '</span>';
                            if ($termEndDate) {
                                $dateLines .= '<span><strong>Tenure End:</strong> ' . e($termEndDate) . '</span>';
                            }
                        }

                        if (!empty($row->relieving_date)) {
                            $dateLines .= '<span class="text-muted" style="font-size:10.5px;"><strong>Relieved:</strong> ' . date('d-m-Y', strtotime($row->relieving_date)) . '</span>';
                        }

                        return '<div class="retired-details-cell">
                                    ' . $badge . '
                                    <span><strong>Nature:</strong> ' . $nature . '</span>
                                    ' . $dateLines . '
                                </div>';
                    })
                    ->addColumn('relieving_letter', function ($row) {
                        $hasLetter = !empty($row->relieving_letter) && file_exists(public_path('uploads/relieving_letters/' . $row->relieving_letter));
                        $relievingDateVal = !empty($row->relieving_date) ? date('Y-m-d', strtotime($row->relieving_date)) : '';
                        $relievingRemarksVal = e($row->relieving_remarks ?? '');
                        $employeeName = e($row->full_name ?? ($row->first_name . ' ' . $row->last_name));
                        $employeeUid = e(strtoupper($row->user->username ?? $row->staff_id ?? 'ID:' . $row->id));
                        $currentFileUrl = $hasLetter ? asset('uploads/relieving_letters/' . $row->relieving_letter) : '';
                        $ext = $hasLetter ? strtolower(pathinfo($row->relieving_letter, PATHINFO_EXTENSION)) : '';
                        $iconClass = ($ext === 'pdf') ? 'fa fa-file-pdf-o text-danger' : (($ext === 'doc' || $ext === 'docx') ? 'fa fa-file-word-o text-primary' : 'fa fa-file-image-o text-warning');

                        $isTeaching = false;
                        if ($row->employeeType && stripos($row->employeeType->name, 'Teaching') !== false && stripos($row->employeeType->name, 'Non') === false) {
                            $isTeaching = true;
                        } elseif ($row->employee_type_id == 1) {
                            $isTeaching = true;
                        }
                        $statusTitle = $row->status ? strtolower(trim($row->status->status_title)) : '';
                        $isPermanent = (in_array($statusTitle, ['permanent', 'regular', 'pay-pension']) || in_array($row->status_id, [13, 14, 15, 16]));
                        $categoryLabel = ($isTeaching && $isPermanent) ? 'Teaching (Permanent)' : 'Non-Teaching / Other';

                        $html = '<div class="relieving-cell-wrapper" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; min-width:140px;">';

                        if ($hasLetter) {
                            $html .= '<a href="' . $currentFileUrl . '" target="_blank" class="btn btn-sm text-white" style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); border-radius: 6px; font-weight: 600; font-size: 11px; padding: 4px 10px; display: inline-flex; align-items: center; gap: 5px; text-decoration: none; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.3);" title="View Relieving Letter"><i class="' . $iconClass . '"></i> View Letter</a>';
                            $html .= '<button type="button" class="btn btn-sm btn-upload-relieving" data-id="' . $row->id . '" data-name="' . $employeeName . '" data-uid="' . $employeeUid . '" data-category="' . $categoryLabel . '" data-relieving-date="' . $relievingDateVal . '" data-remarks="' . $relievingRemarksVal . '" data-file="' . $currentFileUrl . '" style="background: #F8F5FF; color: #7C3AED; border: 1.5px solid #DDD6FE; border-radius: 6px; font-weight: 600; font-size: 10.5px; padding: 3px 8px; display: inline-flex; align-items: center; gap: 4px;" title="Update Relieving Letter & Date"><i class="fa fa-pencil"></i> Update</button>';
                        } else {
                            $html .= '<span class="badge" style="background: #F1F5F9; color: #64748B; border: 1px solid #CBD5E1; border-radius: 20px; padding: 3.5px 10px; font-size: 10.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;"><i class="fa fa-clock-o text-muted"></i> Not Uploaded</span>';
                            $html .= '<button type="button" class="btn btn-sm btn-upload-relieving" data-id="' . $row->id . '" data-name="' . $employeeName . '" data-uid="' . $employeeUid . '" data-category="' . $categoryLabel . '" data-relieving-date="' . $relievingDateVal . '" data-remarks="' . $relievingRemarksVal . '" data-file="" style="background: linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%); color: #ffffff; border: none; border-radius: 6px; font-weight: 600; font-size: 11px; padding: 4px 12px; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 8px rgba(124, 58, 237, 0.28);" title="Upload Relieving Letter"><i class="fa fa-upload"></i> Upload</button>';
                        }
                        $html .= '</div>';
                        return $html;
                    })
                    ->addColumn('action', function ($data) {
                        $button = '';
                        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {
                            $button .= '<a href="' . route('employees.show', $data->id) . '" class="action-gear-btn" data-toggle="tooltip" data-placement="top" title="View / Edit Details"><i class="fa fa-edit"></i></a>';
                        }
                        return '<div class="employee-action-cell">' . $button . '</div>';
                    })
                    ->rawColumns(['name', 'institute', 'contact', 'exit_details', 'relieving_letter', 'action'])
                    ->make(true);
            }
            return view('employee.index', compact('departments', 'roles', 'designations', 'prefix', 'colleges', 'office_shifts', 'employee_types', 'status'))
                ->with('isRetiredEmployeeList', $request->boolean('retired'));
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-details-employee') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {
                $validator = Validator::make(
                    $request->only(
                        'prefix_id',
                        'first_name',
                        'last_name',
                        'full_name_hi',
                        'father_name',
                        'mother_name',
                        'email',
                        'contact_no',
                        'date_of_birth',
                        'gender',
                        'username',
                        'role_users_id',
                        'password',
                        'password_confirmation',
                        'college_id',
                        'department_id',
                        'designation_id',
                        'office_shift_id',
                        'employee_type',
                        'joining_date',
                        'status_id',
                    ),
                    [
                        'prefix_id'    => 'required',
                        'first_name'   => 'required',
                        'full_name_hi' => 'required',
                        'father_name'  => 'required',
                        'mother_name'  => 'required',
                        'contact_no'   => 'required',
                        'date_of_birth'=> 'required',
                        'college_id'   => 'required',
                        'department_id'=> 'required',
                        'designation_id'=> 'required',
                        'username'     => 'required|unique:users',
                        'role_users_id'=> 'required',
                        'password'     => 'required|min:4|confirmed',
                        'joining_date' => 'required',
                        'employee_type'=> 'required',
                        'status_id'    => 'required',
                    ]
                );

                if ($validator->fails()) {
                    return response()->json(['errors' => $validator->errors()->all()]);
                }

                $formatted_dob = $this->parseDateForStorage($request->date_of_birth);
                $formatted_joining = $this->parseDateForStorage($request->joining_date);

                $formatted_exit_date = null;

                $data = [];
                $data['prefix_id'] = $request->prefix_id;
                $data['first_name'] = $request->first_name;
                $data['last_name'] = $request->last_name;
                $data['full_name_hi'] = $request->full_name_hi;
                $data['father_name'] = $request->father_name;
                $data['mother_name'] = $request->mother_name;
                $data['staff_id'] = $request->username;
                $data['date_of_birth'] = $formatted_dob;
                $data['gender'] = $request->gender;
                $data['department_id'] = $request->department_id;
                $data['college_id'] = $request->college_id;
                $data['designation_id'] = $request->designation_id;
                $data['pension_type'] = $request->pension_type;
                $data['pf_number'] = $request->pf_number;
                $data['office_shift_id'] = $request->office_shift_id;

                $data['email'] = strtolower(trim($request->email));
                $data['role_users_id'] = $request->role_users_id;
                $data['contact_no'] = $request->contact_no;
                $data['employee_type_id'] = $request->employee_type;
                $data['joining_date'] = $formatted_joining;
                $data['exit_date'] = $formatted_exit_date;
                $data['status_id'] = $request->status_id;
                $data['is_active'] = 1;

                $user = [];
                $user['first_name'] = $request->first_name;
                $user['last_name'] = $request->last_name;
                $user['username'] = strtolower(trim($request->username));
                $user['email'] = strtolower(trim($request->email));
                $user['password'] = bcrypt($request->password);
                $user['role_users_id'] = $request->role_users_id;
                $user['contact_no'] = $request->contact_no;
                $user['is_active'] = 1;

                $photo = $request->profile_photo;
                $file_name = null;

                if (isset($photo)) {
                    $new_user = $request->username;
                    if ($photo->isValid()) {
                        $file_name = preg_replace('/\s+/', '', $new_user) . '_' . time() . '.' . $photo->getClientOriginalExtension();
                        $photo->storeAs('profile_photos', $file_name);
                        $user['profile_photo'] = $file_name;
                    }
                }

                DB::beginTransaction();
                try {
                    $created_user = User::create($user);
                    $created_user->syncRoles($request->role_users_id);

                    $data['id'] = $created_user->id;

                    $employee = Employee::create($data);

                    $this->allLeaveTypeDataNewlyStore($employee);

                    DB::commit();
                } catch (Exception $e) {
                    DB::rollback();
                    return response()->json(['error' => $e->getMessage()]);
                } catch (Throwable $e) {
                    DB::rollback();
                    return response()->json(['error' => $e->getMessage()]);
                }

                return response()->json(['success' => __('Data Added successfully.')]);
            }
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function show(Employee $employee)
    {
        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {

            $employee->load(['idCard', 'idCardSettings']);

            if (auth()->user()->role_users_id == 3) {
                $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
                $designations = designation::select('id', 'designation_name')->get();
                $departments = department::whereIn('college_id', explode(',', auth()->user()->college_id))->get();
            } else {
                $colleges = College::all();
                $departments = department::all();
                $designations = designation::all();
            }
            $prefixes = NamePrefix::orderBy('prefix_name', 'asc')->get();

            $employee_types = EmployeeType::all();
            $family_relation = FamilyRelation::all();
            $category = Category::all();
            $sub_category = subCategory::all();
            $disciplines = Discipline::orderBy('discipline_name', 'asc')->get();
            $house = HouseType::select('id', 'house_type', 'house_cost', 'water_charge', 'accomodation_charge')->get();

            $office_shifts = office_shift::select('id', 'shift_name')->get();

            // retirement_year + year chahiye taaki profile form me Date of Birth se
            // Date of Retirement khud calculate ho sake (rules app/Imports/UsersImport.php jaisa)
            $statuses = status::select('id', 'employee_type_id', 'status_title', 'retirement_year', 'year')->get();
            $countries = DB::table('countries')->select('id', 'name')->get();
            $relations = DB::table('family_relation')->select('id', 'name')->get();
            $deductions = DB::table('deduction')->select('id', 'name')->get();
            $allowance = DB::table('allowence')->select('id', 'name')->get();
            $donation = DB::table('donation')->select('id', 'name')->get();
            $gradepays = GradePay::select('id', 'grade_pay_name', 'grade_pay_band', 'grade_pay_level', 'status')->orderBy('grade_pay_name', 'asc')->get();
            $gradepayvalue = Gradepayvalue::select('id', 'gradepayvalue_name', 'gradepay_id', 'year', 'status')->get();

            $document_types = DocumentType::select('id', 'document_type')->where('employee_type_id', $employee->employee_type)->orderBy('document_type', 'asc')->get();

            $certificate = EmployeeCertificateAttest::where('employee_id', $employee->id)->first();

            $education_levels = QualificationEducationLevel::select('id', 'name')->orderBy('name', 'asc')->get();
            $language_skills = QualificationLanguage::select('id', 'name')->orderBy('name', 'asc')->get();
            $general_skills = QualificationSkill::select('id', 'name')->orderBy('name', 'asc')->get();
            $employee_address = $employee->employee_address;
            $employee_nominee = $employee->employee_nominee;
            $government_quarter = $employee->government_quarter;
            $employee_dependent = $employee->employee_dependent;
            $employee_cert_attest  = $employee->employee_certificate_attest;

            $award_details = DB::table('award_details')
                ->leftJoin('employees as approver', 'award_details.approved_rejected_by', '=', 'approver.id')
                ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
                ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
                ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
                ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
                ->select(
                    'award_details.*',
                    'employees.first_name',
                    'employees.last_name',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'awarding_body_organizations.name as awarding_body_organization',
                    'level_of_awards.name as level_of_award',
                    'category_of_awards.name as category_field_of_award',
                    'approver_prefix.prefix_name as approver_prefix_name',
                    'approver.first_name as approver_first_name',
                    'approver.last_name as approver_last_name'
                )
                ->where('award_details.user_id', $employee->id)
                ->orderBy('award_details.id', 'DESC')
                ->get();

            $tickets = SupportTicket::with('college:id,name', 'employee:id,id,first_name,last_name,prefix_id', 'department:id,department_name', 'employee.namePrefix:id,prefix_name')
                ->where('employee_id', $employee->id)
                ->get();

            $warnings_query = DB::table('warnings')
                ->join('employees', 'warnings.warning_to', '=', 'employees.id')
                ->join('warnings_type', 'warnings.warning_type', '=', 'warnings_type.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
                ->select(
                    'warnings.*',
                    'colleges.name as college_name',
                    'warnings_type.warning_title',
                    DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                );

            $emp_designation_id = DB::table('employees')->where('id', $employee->id)->value('designation_id');
            $employee_id = $employee->id;

            $warnings_query->where(function ($query) use ($employee_id, $emp_designation_id) {
                $query->where('warnings.warning_to', $employee_id)
                    ->orWhereRaw("FIND_IN_SET(?, warnings.other_consulting_officer)", [$emp_designation_id]);
            });

            $warnings_data = $warnings_query->get();

            foreach ($warnings_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }

            $terminations_query = DB::table('terminations')
                ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
                ->join('termination_types', 'terminations.termination_type', '=', 'termination_types.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
                ->select(
                    'terminations.*',
                    'colleges.name as college_name',
                    'termination_types.termination_title',
                    DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                );

            $emp_designation_id = DB::table('employees')->where('id', $employee_id)->value('designation_id');

            $terminations_query->where(function ($query) use ($employee_id, $emp_designation_id) {
                $query->where('terminations.terminated_employee', $employee_id)
                    ->orWhereRaw("FIND_IN_SET(?, terminations.other_consulting_officer)", [$emp_designation_id]);
            });

            $terminations_data = $terminations_query->get();

            foreach ($terminations_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }

            $emp_designation_id_resignation = DB::table('employees')->where('id', $employee->id)->first();
            $resignations = DB::table('resignations')
                ->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
                ->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
                ->where('employees.department_id', $emp_designation_id_resignation->department_id ?? null)
                ->orderBy('resignations.id', 'DESC')
                ->get();

            $traning_details = DB::table('traning_details')
                ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
                ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
                ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
                ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
                ->select(
                    'traning_details.*',
                    'employees.first_name',
                    'employees.last_name',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'type_of_tranings.name as type_of_traning',
                    'mode_of_tranings.name as mode_of_traning',
                    'organizing_institute_agency.name as organizing_institution_agency',
                    'platforms.name as platform',
                )
                ->where('traning_details.user_id', $employee->id)
                ->orderBy('traning_details.id', 'DESC')
                ->get();

            $leave_details = leave::leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('colleges', 'leaves.college_id', '=', 'colleges.id')
                ->leftjoin('departments', 'leaves.department_id', '=', 'departments.id')
                ->leftjoin('designations', 'leaves.designation_id', '=', 'designations.id')
                ->leftjoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
                ->leftjoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
                ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
                ->leftjoin('employees as rep_emp', 'leaves.replacement_during_leave', '=', 'rep_emp.id')
                ->leftjoin('name_prefixes as rep_prefix', 'rep_emp.prefix_id', '=', 'rep_prefix.id')
                ->select(
                    'leaves.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name as department_name',
                    'designations.designation_name as designation_name',
                    'employee_types.name as employee_category_name',
                    'statuses.status_title as nature_of_employment_name',
                    'leave_types.leave_type as leave_type_name',
                    DB::raw("TRIM(CONCAT(COALESCE(rep_prefix.prefix_name, ''), ' ', COALESCE(rep_emp.first_name, ''), ' ', COALESCE(rep_emp.last_name, ''))) as replacement_employee_name")
                )
                ->where('leaves.employee_id', $employee->id)
                ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected', 'Cancelled')")
                ->orderBy('id', 'DESC')
                ->get();

            foreach ($leave_details as $leave) {
                $employeeIds = !empty($leave->reporting_designation_employee_id) ? explode(',', $leave->reporting_designation_employee_id) : [];

                $employeeNames = \App\Models\Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->whereIn('employees.id', $employeeIds)
                    ->selectRaw("CONCAT( COALESCE(name_prefixes.prefix_name, ''),' ', employees.first_name, ' ', employees.last_name) as employee_full_name")
                    ->pluck('employee_full_name')
                    ->toArray();

                $leave->reporting_employee_names = implode(', ', $employeeNames);
            }

            $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee->id)->first();
            $remaining_leave_data = [];

            if ($employeeLeaveTypeDetail) {
                $leaveTypes = @unserialize($employeeLeaveTypeDetail->leave_type_detail) ?: [];

                foreach ($leaveTypes as $leave) {
                    if (($leave['employee_type_id'] ?? null) != $employee->employee_type_id) {
                        continue;
                    }
                    $remaining_leave_data[] = [
                        'leave_type_id' => $leave['leave_type_id'] ?? null,
                        'leave_type' => $leave['leave_type'] ?? '',
                        'allocated_day' => (int)($leave['allocated_day'] ?? 0),
                        'remaining_allocated_day' => (int)($leave['remaining_allocated_day'] ?? 0),
                    ];
                }
            }

            $remaining_leave_history_data = [];
            $employeeLeaveHistories = EmployeeLeaveHistory::where('employee_id', $employee->id)
                ->orderBy('year', 'DESC')
                ->get();

            foreach ($employeeLeaveHistories as $history) {
                $histLeaveTypes = @unserialize($history->leave_type_detail) ?: [];
                foreach ($histLeaveTypes as $lType) {
                    if (($lType['employee_type_id'] ?? null) != $employee->employee_type_id) {
                        continue;
                    }
                    $remaining_leave_history_data[] = [
                        'year' => $history->year,
                        'leave_type_id' => $lType['leave_type_id'] ?? null,
                        'leave_type' => $lType['leave_type'] ?? '',
                        'allocated_day' => (int)($lType['allocated_day'] ?? 0),
                        'remaining_allocated_day' => (int)($lType['remaining_allocated_day'] ?? 0),
                    ];
                }
            }

            $payslips = Payslip::leftJoin('employees', 'payslips.employee_id', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
                ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
                ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
                ->select(
                    'payslips.*',
                    'employees.first_name',
                    'employees.last_name',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'employee_types.name as employee_category',
                    'statuses.status_title as nature_of_employment',
                    'employee_bank_accounts.account_holder_name',
                    'employee_bank_accounts.account_number',
                    'employee_bank_accounts.bank_name',
                    'employee_bank_accounts.bank_code',
                    'employee_bank_accounts.branch_address',
                    'employee_bank_accounts.branch_city',
                    'employee_bank_accounts.branch_state',
                    'employee_bank_accounts.branch_country',
                )
                ->where('payslips.employee_id', $employee->id)
                ->orderByDesc('payslips.id')
                ->get();

            $probations = DB::table('employee_probation_report')
                ->where('employee_id', $employee->id)
                ->orderBy('id', 'desc')
                ->get();

            $increments = DB::table('empoyee_acp_macp_increment_details')
                ->where('employee_id', $employee->id)
                ->orderBy('id', 'desc')
                ->get();

            $promotions_data = DB::table('promotions')
                ->where('employee_id', $employee->id)
                ->orderBy('id', 'desc')
                ->get();

            $appointment_letters = DB::table('employee_appointment_joining_letters')
                ->where('employee_id', $employee->id)
                ->orderBy('id', 'desc')
                ->get();

            $noc_applications = DB::table('noc_applications')
                ->where('employee_id', $employee->id)
                ->orWhere('user_id', $employee->id)
                ->orderBy('id', 'desc')
                ->get();

            $roles = Role::where('id', '!=', 3)->where('is_active', 1)->select('id', 'name')->get();
            return view('employee.dashboard', compact(
                'prefixes',
                'employee',
                'employee_types',
                'countries',
                'colleges',
                'house',
                'departments',
                'designations',
                'statuses',
                'office_shifts',
                'document_types',
                'education_levels',
                'language_skills',
                'general_skills',
                'roles',
                'employee_address',
                'employee_nominee',
                'employee_dependent',
                'employee_cert_attest',
                'category',
                'sub_category',
                'certificate',
                'family_relation',
                'disciplines',
                'relations',
                'government_quarter',
                'gradepays',
                'gradepayvalue',
                'deductions',
                'allowance',
                'donation',
                'award_details',
                'tickets',
                'warnings_data',
                'terminations_data',
                'resignations',
                'traning_details',
                'leave_details',
                'remaining_leave_data',
                'remaining_leave_history_data',
                'payslips',
                'probations',
                'increments',
                'promotions_data',
                'appointment_letters',
                'noc_applications',
            ));
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    public function storeIdCard(Request $request, Employee $employee)
    {
        $user = auth()->user();
        if (!$user || !($user->can('modify-details-employee') || $user->id == $employee->id || $user->role_users_id == 3)) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        $validator = Validator::make($request->all(), [
            'id_card' => 'required|file|max:10240|mimes:pdf,jpg,jpeg,png',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
        }

        $file = $request->file('id_card');
        $fileName = 'employee_' . $employee->id . '_id_card_' . time() . '.' . $file->getClientOriginalExtension();
        $filePath = 'id_cards/' . $fileName;
        $oldCard = $employee->idCard;

        $file->storeAs('id_cards', $fileName);

        if ($oldCard) {
            $oldPath = public_path('uploads/' . $oldCard->file_path);
            if (file_exists($oldPath)) {
                unlink($oldPath);
            }
        } else {
            $oldCard = new EmployeeIdCard();
            $oldCard->employee_id = $employee->id;
        }

        $oldCard->file_name = $fileName;
        $oldCard->original_file_name = $file->getClientOriginalName();
        $oldCard->file_path = $filePath;
        $oldCard->mime_type = $file->getMimeType() ?: 'application/octet-stream';
        $oldCard->file_size = $file->getSize();
        $oldCard->save();

        return response()->json([
            'success' => __('ID Card saved successfully.'),
            'file_name' => $oldCard->original_file_name,
            'view_url' => route('employee_id_card.view', $employee),
            'download_url' => route('employee_id_card.download', $employee),
        ]);
    }

    public function viewIdCard(Employee $employee)
    {
        return $this->idCardFileResponse($employee, false);
    }

    public function downloadIdCard(Employee $employee)
    {
        return $this->idCardFileResponse($employee, true);
    }

    protected function idCardFileResponse(Employee $employee, bool $download)
    {
        $card = $employee->idCard;
        $filePath = $card ? public_path('uploads/' . $card->file_path) : null;
        if (!$card || !file_exists($filePath)) {
            $pdf = PDF::loadView('employee.id_card.card', [
                'employee' => $employee->load(['user', 'college', 'department', 'designation', 'namePrefix', 'idCardSettings']),
                'authority' => null,
                'settings' => $employee->idCardSettings,
            ])->setPaper([0, 0, 242.65, 153.07], 'landscape');

            $fileName = 'ID_Card_' . ($employee->staff_id ?: $employee->id) . '.pdf';
            return $download ? $pdf->download($fileName) : $pdf->stream($fileName);
        }

        return $download ? response()->download($filePath, $card->original_file_name) : response()->file($filePath);
    }

    public function saveIdCardSettings(Request $request, Employee $employee)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        $validator = Validator::make($request->all(), [
            'institution_name' => 'nullable|string|max:191',
            'institution_tagline' => 'nullable|string|max:255',
            'college_name' => 'nullable|string|max:191',
            'card_title' => 'nullable|string|max:100',
            'signatory_title' => 'nullable|string|max:100',
            'green_logo' => 'nullable|file|max:20480',
            'qr_code_image' => 'nullable|file|max:20480',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
        }

        $settings = $employee->idCardSettings ?: new EmployeeIdCardSetting(['employee_id' => $employee->id]);
        if ($request->has('institution_name')) $settings->institution_name = $request->institution_name;
        if ($request->has('institution_tagline')) $settings->institution_tagline = $request->institution_tagline;
        if ($request->has('college_name')) $settings->college_name = $request->college_name;
        if ($request->has('card_title')) $settings->card_title = $request->card_title;
        if ($request->has('signatory_title')) $settings->signatory_title = $request->signatory_title;

        if ($request->hasFile('green_logo')) {
            if ($settings->logo_path && file_exists(public_path('uploads/' . $settings->logo_path))) {
                @unlink(public_path('uploads/' . $settings->logo_path));
            }
            $file = $request->file('green_logo');
            $fileName = 'employee_' . $employee->id . '_id_logo_' . time() . '.' . $file->getClientOriginalExtension();
            $directory = public_path('uploads/id_card_logos');
            if (!is_dir($directory)) {
                mkdir($directory, 0755, true);
            }
            $file->move($directory, $fileName);
            $settings->logo_path = 'id_card_logos/' . $fileName;
        }

        if ($request->hasFile('qr_code_image')) {
            if ($settings->qr_code_path && file_exists(public_path('uploads/' . $settings->qr_code_path))) {
                @unlink(public_path('uploads/' . $settings->qr_code_path));
            }
            $file = $request->file('qr_code_image');
            $fileName = 'qr_emp_' . $employee->id . '_' . time() . '.' . $file->getClientOriginalExtension();
            $directory = public_path('uploads/id_card_qrcodes');
            if (!is_dir($directory)) {
                mkdir($directory, 0755, true);
            }
            $file->move($directory, $fileName);
            $settings->qr_code_path = 'id_card_qrcodes/' . $fileName;
        }

        $settings->save();

        return response()->json(['success' => __('ID Card information saved successfully.')]);
    }

    public function idCardAuthority(Employee $employee)
    {
        $employee->load('idCardSettings');

        return view('employee.id_card.authority.index', compact('employee'));
    }

    public function saveIdCardAuthority(Request $request, Employee $employee)
    {
        $user = auth()->user();
        if (!$user || !($user->can('modify-details-employee') || $user->id == $employee->id || $user->role_users_id == 3)) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        $validator = Validator::make($request->all(), [
            'authority_signature' => 'nullable|image|max:5120|mimes:png,jpg,jpeg,webp',
            'holder_signature' => 'nullable|image|max:5120|mimes:png,jpg,jpeg,webp',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
        }

        $settings = $employee->idCardSettings ?: new EmployeeIdCardSetting(['employee_id' => $employee->id]);
        $directory = public_path('uploads/id_card_signatures');
        if (!is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        foreach ([
            'authority_signature' => 'authority_signature_path',
            'holder_signature' => 'holder_signature_path',
        ] as $input => $column) {
            if (!$request->hasFile($input)) {
                continue;
            }

            if ($settings->{$column} && file_exists(public_path('uploads/' . $settings->{$column}))) {
                unlink(public_path('uploads/' . $settings->{$column}));
            }

            $file = $request->file($input);
            $fileName = 'employee_' . $employee->id . '_' . $input . '_' . time() . '.' . $file->getClientOriginalExtension();
            $file->move($directory, $fileName);
            $settings->{$column} = 'id_card_signatures/' . $fileName;
        }

        $settings->save();

        return response()->json(['success' => __('Signature images saved successfully.')]);
    }

    public function idCardSignatory(Employee $employee)
    {
        $employee->load('idCardSignatory');
        return view('employee.id_card.authority.index', compact('employee'));
    }

    public function currentEmployeeIdCardSignatory()
    {
        $user = auth()->user();
        $employee = $user ? Employee::find($user->id) : null;

        if (!$employee) {
            $employee = Employee::query()->orderBy('id')->first();
        }

        abort_unless($employee, 404, __('Employee profile not found.'));

        $employee->load('idCardSignatory');
        return view('employee.id_card.authority.index', compact('employee'));
    }

    public function saveIdCardSignatory(Request $request, Employee $employee)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        $validator = Validator::make($request->all(), [
            'authority_signature' => 'nullable|file',
            'institution_name'    => 'nullable|string|max:191',
            'institution_tagline' => 'nullable|string|max:255',
            'college_name'        => 'nullable|string|max:191',
            'card_title'          => 'nullable|string|max:100',
            'signatory_title'     => 'nullable|string|max:100',
            'green_logo'          => 'nullable|file',
            'uttarakhand_logo'    => 'nullable|file',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()], 422);
        }

        $signatory = $employee->idCardSignatory ?: new EmployeeIdCardSignatory(['employee_id' => $employee->id]);
        $sigDirectory = public_path('uploads/id_card_signatories');
        if (!is_dir($sigDirectory)) {
            mkdir($sigDirectory, 0755, true);
        }

        if ($request->hasFile('uttarakhand_logo')) {
            if ($signatory->uttarakhand_logo_path && file_exists(public_path('uploads/' . $signatory->uttarakhand_logo_path))) {
                @unlink(public_path('uploads/' . $signatory->uttarakhand_logo_path));
            }
            $file = $request->file('uttarakhand_logo');
            $fileName = 'emp_' . $employee->id . '_uttarakhand_logo_' . time() . '.' . $file->getClientOriginalExtension();
            $file->move($sigDirectory, $fileName);
            $signatory->uttarakhand_logo_path = 'id_card_signatories/' . $fileName;
        }

        $signatory->save();

        $settings = $employee->idCardSettings ?: new \App\Models\EmployeeIdCardSetting(['employee_id' => $employee->id]);

        if ($request->has('institution_name'))   $settings->institution_name   = $request->institution_name;
        if ($request->has('institution_tagline')) $settings->institution_tagline = $request->institution_tagline;
        if ($request->has('college_name'))        $settings->college_name        = $request->college_name;
        if ($request->has('card_title'))          $settings->card_title          = $request->card_title;
        if ($request->has('signatory_title'))     $settings->signatory_title     = $request->signatory_title;

        if ($request->hasFile('authority_signature')) {
            if ($settings->authority_signature_path && file_exists(public_path('uploads/' . $settings->authority_signature_path))) {
                @unlink(public_path('uploads/' . $settings->authority_signature_path));
            }
            $file = $request->file('authority_signature');
            $fileName = 'emp_' . $employee->id . '_authority_sign_' . time() . '.' . $file->getClientOriginalExtension();
            $authDirectory = public_path('uploads/id_card_signatories');
            if (!is_dir($authDirectory)) {
                mkdir($authDirectory, 0755, true);
            }
            $file->move($authDirectory, $fileName);
            $settings->authority_signature_path = 'id_card_signatories/' . $fileName;
        }

        if ($request->hasFile('green_logo')) {
            if ($settings->logo_path && file_exists(public_path('uploads/' . $settings->logo_path))) {
                @unlink(public_path('uploads/' . $settings->logo_path));
            }
            $file = $request->file('green_logo');
            $fileName = 'employee_' . $employee->id . '_id_logo_' . time() . '.' . $file->getClientOriginalExtension();
            $logoDirectory = public_path('uploads/id_card_logos');
            if (!is_dir($logoDirectory)) {
                mkdir($logoDirectory, 0755, true);
            }
            $file->move($logoDirectory, $fileName);
            $settings->logo_path = 'id_card_logos/' . $fileName;
        }

        $settings->save();

        return response()->json(['success' => __('Signature images saved successfully.')]);
    }

    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            DB::beginTransaction();
            try {
                Employee::whereId($id)->delete();
                $this->unlink($id);
                User::whereId($id)->delete();

                DB::commit();
            } catch (Exception $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            } catch (Throwable $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            }

            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function unlink($employee)
    {
        $user = User::findOrFail($employee);
        $file_path = $user->profile_photo;

        if ($file_path) {
            $file_path = public_path('uploads/profile_photos/' . $file_path);
            if (file_exists($file_path)) {
                unlink($file_path);
            }
        }
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            $employee_id = $request['employeeIdArray'];

            $user = User::whereIntegerInRaw('id', $employee_id)->where('role_users_id', '!=', 1);

            if ($user->delete()) {
                return response()->json(['success' => __('Data is successfully deleted')]);
            }
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function updateBasicInfo(Request $request, $id)
    {
        return $this->infoUpdate($request, $id);
    }

    public function infoUpdate(Request $request, $employee)
    {
        $logged_user = auth()->user();
        $employeeId = is_object($employee) ? $employee->id : $employee;

        if (!$logged_user || !($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3 || $logged_user->id == $employeeId || $logged_user->can('modify-details-employee'))) {
            return response()->json(['success' => false, 'error' => __('You are not authorized')], 403);
        }

        // Normalize and clean inputs
        if ($request->has('pan_number')) {
            $request->merge(['pan_number' => $request->pan_number ? strtoupper(trim($request->pan_number)) : null]);
        }
        if ($request->has('adhar_number')) {
            $request->merge(['adhar_number' => $request->adhar_number ? trim(str_replace(' ', '', $request->adhar_number)) : null]);
        }
        if ($request->has('contact_no')) {
            $request->merge(['contact_no' => $request->contact_no ? trim($request->contact_no) : null]);
        }
        if ($request->has('username') && filled($request->username)) {
            $request->merge(['username' => strtolower(trim($request->username))]);
        }
        if ($request->has('email') && filled($request->email)) {
            $request->merge(['email' => strtolower(trim($request->email))]);
        }

        $validator = Validator::make(
            $request->all(),
            [
                'first_name' => 'nullable|string|max:255',
                'last_name' => 'nullable|string|max:255',
                'username' => 'nullable|string|max:255',
                'email' => 'nullable|max:255',
                'contact_no' => 'nullable',
                'staff_id' => 'nullable',
                'prefix_id' => 'nullable',
                'college_id' => 'nullable',
                'department_id' => 'nullable',
                'designation_id' => 'nullable',
                'employee_type' => 'nullable',
                'status_id' => 'nullable',
                'office_shift_id' => 'nullable',
                'role_users_id' => 'nullable',
                'pension_type' => 'nullable|string|max:255',
                'pf_number' => 'nullable|string|max:255',
                'date_of_birth' => 'nullable',
                'joining_date' => 'nullable',
                'adhar_number' => 'nullable|string|max:255',
                'pan_number' => 'nullable|string|max:255',
                'relieving_letter' => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:5120',
            ]
        );

        if ($validator->fails()) {
            \Log::info('Validation warnings bypassed: ' . implode(' ', $validator->errors()->all()));
        }

        // Parse and format Date of Birth
        $formatted_dob = null;
        if ($request->has('date_of_birth')) {
            $formatted_dob = $this->parseDateForStorage($request->date_of_birth);
        }

        // Parse and format Joining Date
        $formatted_joining = null;
        if ($request->has('joining_date')) {
            $formatted_joining = $this->parseDateForStorage($request->joining_date);
        }

        $job_extention_data = DB::table('job_extentions')->where('employee_id', $employeeId)->where('status', 1)->latest()->first();

        if ($job_extention_data) {
            $formatted_exit_date = $job_extention_data->extention_date;
        } else {
            $formatted_exit_date = null;
            if ($formatted_dob) {
                try {
                    $employee_type = $request->employee_type;
                    $status_id = $request->status_id;

                    $status_data = Status::where('employee_type_id', $employee_type)
                        ->where('id', $status_id)
                        ->first();

                    if ($status_data) {
                        $retirement_value = (int) $status_data->retirement_year;
                        $unit = strtolower($status_data->year ?? 'year');

                        $date_of_birth = Carbon::parse($formatted_dob);

                        switch ($unit) {
                            case 'day':
                                $exit_date = $date_of_birth->copy()->addDays($retirement_value);
                                break;
                            case 'month':
                                $exit_date = $date_of_birth->copy()->addMonths($retirement_value);
                                break;
                            case 'year':
                            default:
                                $exit_date = $date_of_birth->copy()->addYears($retirement_value);
                                break;
                        }

                        if ($exit_date) {
                            $day = $exit_date->day;
                            if ($day == 1) {
                                $exit_date = $exit_date->subMonth()->endOfMonth();
                            } else {
                                $exit_date = $exit_date->endOfMonth();
                            }
                            $formatted_exit_date = $exit_date->format('Y-m-d');
                        }
                    }
                } catch (\Throwable $te) {
                    \Log::warning('Exit date calculation skipped: ' . $te->getMessage());
                    $formatted_exit_date = null;
                }
            }
        }

        $data = [];
        $data['prefix_id'] = $request->prefix_id;
        $data['first_name'] = $request->first_name;
        $data['last_name'] = $request->last_name;
        $data['full_name_hi'] = $request->full_name_hi;
        $data['father_name'] = $request->father_name;
        $data['mother_name'] = $request->mother_name;
        if ($request->filled('username')) {
            $data['staff_id'] = strtolower(trim($request->username));
        }

        // Set formatted Date of Birth
        if ($request->has('date_of_birth')) {
            $data['date_of_birth'] = $formatted_dob;
        }

        $data['place_of_birth'] = $request->place_of_birth;
        $data['gender'] = $request->gender;
        $data['department_id'] = $request->department_id;
        $data['college_id'] = $request->college_id;
        $data['designation_id'] = $request->designation_id;
        $data['pension_type'] = $request->pension_type;
        $data['pf_number'] = $request->pf_number;
        $data['office_shift_id'] = $request->office_shift_id;
        $data['status_id'] = $request->status_id;
        $data['marital_status'] = $request->marital_status;

        // Set formatted Joining Date & Exit Date
        if ($request->has('joining_date')) {
            $data['joining_date'] = $formatted_joining;
            if ($formatted_exit_date) {
                $data['exit_date'] = $formatted_exit_date;
            }
        }

        $data['house_type_id'] = $request->house_type_id;
        $data['address'] = $request->address;
        $data['city'] = $request->city;
        $data['state'] = $request->state;
        $data['country'] = $request->country;
        $data['zip_code'] = $request->zip_code;

        if ($request->filled('email')) {
            $data['email'] = strtolower(trim($request->email));
        }
        if ($request->has('role_users_id') && $request->role_users_id !== null) {
            $data['role_users_id'] = $request->role_users_id;
        }
        $data['contact_no'] = $request->contact_no;
        if ($request->has('employee_type')) {
            $data['employee_type_id'] = $request->employee_type;
        }
        $data['adhar_number'] = $request->adhar_number;
        $data['pan_number'] = $request->pan_number;
        $data['height'] = $request->height;
        $data['blood_group'] = $request->blood_group;
        $data['identification1'] = $request->identification1;
        $data['identification2'] = $request->identification2;
        $data['nationality'] = $request->nationality;
        $data['epic_no'] = $request->epic_no;
        if ($request->has('discipline')) {
            $disc = $request->discipline;
            if (is_array($disc)) {
                $disc = implode(',', array_filter($disc));
            }
            if ($request->employee_type == 1) {
                $data['discipline'] = $disc;
            } else {
                $data['discipline'] = null;
            }
        }

        $data['religion_id'] = $request->religion_id;
        $data['group_name'] = $request->group_name;
        $data['goverment_varical_allowted'] = $request->goverment_varical_allowted;
        $data['marriege_registration_no'] = $request->marriege_registration_no;
        $data['marriege_registration_date'] = $request->marriege_registration_date ? $this->parseDateForStorage($request->marriege_registration_date) : null;

        // Handle Relieving Letter file upload (Allowed: PDF, JPG, PNG, DOCX, Max 5MB)
        if ($request->hasFile('relieving_letter')) {
            $rlFile = $request->file('relieving_letter');
            if ($rlFile->isValid()) {
                $ext = strtolower($rlFile->getClientOriginalExtension());
                if (in_array($ext, ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'])) {
                    $rlDir = public_path('uploads/relieving_letters');
                    if (!is_dir($rlDir)) {
                        mkdir($rlDir, 0755, true);
                    }
                    // Fetch existing relieving letter to clean up old file if replacing
                    $existingLetter = is_object($employee) 
                        ? $employee->relieving_letter 
                        : DB::table('employees')->where('id', $employeeId)->value('relieving_letter');
                    if ($existingLetter && file_exists($rlDir . '/' . $existingLetter)) {
                        @unlink($rlDir . '/' . $existingLetter);
                    }

                    $fileName = 'relieving_emp_' . $employeeId . '_' . time() . '.' . $ext;
                    $rlFile->move($rlDir, $fileName);
                    $data['relieving_letter'] = $fileName;
                } else {
                    return response()->json([
                        'success' => false,
                        'errors' => ['relieving_letter' => ['Only PDF, JPG, PNG, DOCX files are allowed for Relieving Letter.']],
                        'message' => 'Only PDF, JPG, PNG, DOCX files are allowed for Relieving Letter.'
                    ], 422);
                }
            }
        }

        // Preserve inactive status if employee is retired or term-ended (is_active == 0)
        $currentIsActive = is_object($employee) 
            ? $employee->is_active 
            : DB::table('employees')->where('id', $employeeId)->value('is_active');
        if ($currentIsActive !== null && (int)$currentIsActive === 0) {
            $data['is_active'] = 0;
        } else {
            $data['is_active'] = 1;
        }

        $user = [];
        if ($request->has('first_name')) $user['first_name'] = $request->first_name;
        if ($request->has('last_name')) $user['last_name'] = $request->last_name;
        if ($request->filled('username')) $user['username'] = strtolower(trim($request->username));
        if ($request->filled('email')) $user['email'] = strtolower(trim($request->email));
        if ($request->has('role_users_id') && $request->role_users_id !== null) $user['role_users_id'] = $request->role_users_id;
        if ($request->has('contact_no')) $user['contact_no'] = $request->contact_no;
        if ($currentIsActive !== null && (int)$currentIsActive === 0) {
            $user['is_active'] = 0;
        } else {
            $user['is_active'] = 1;
        }

        DB::beginTransaction();
        try {
            User::where('id', $employeeId)->update($user);

            if (is_object($employee)) {
                $employee->update($data);
            } else {
                Employee::where('id', $employeeId)->update($data);
            }

            try {
                $usertest = User::find($employeeId);
                if ($usertest && !empty($data['role_users_id'])) {
                    $usertest->syncRoles($data['role_users_id']);
                }
            } catch (\Throwable $roleEx) {
                \Log::warning('Role sync warning: ' . $roleEx->getMessage());
            }

            if ($request->employee_type == 1) {
                try {
                    $disciplines = (array) $request->discipline;
                    $ids_csv = implode(',', array_filter($disciplines));

                    $existing = DB::table('employee_specialization')
                        ->where('employee_id', $employeeId)
                        ->first();

                    if ($existing) {
                        DB::table('employee_specialization')
                            ->where('id', $existing->id)
                            ->where('employee_id', $employeeId)
                            ->update([
                                'employee_id' => $employeeId,
                                'discipline_id' => $ids_csv,
                                'updated_at' => now()
                            ]);
                    } else {
                        DB::table('employee_specialization')
                            ->insert([
                                'employee_id' => $employeeId,
                                'discipline_id' => $ids_csv,
                                'created_at' => now(),
                                'updated_at' => now()
                            ]);
                    }
                } catch (\Throwable $specEx) {
                    \Log::warning('Specialization warning: ' . $specEx->getMessage());
                }
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollback();
            \Log::error('Employee infoUpdate error: ' . $e->getMessage());
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $e->getMessage(), 'error' => $e->getMessage()], 500);
            }
            return redirect()->back()->with('error', $e->getMessage());
        } catch (\Throwable $e) {
            DB::rollback();
            \Log::error('Employee infoUpdate throwable: ' . $e->getMessage());
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $e->getMessage(), 'error' => $e->getMessage()], 500);
            }
            return redirect()->back()->with('error', $e->getMessage());
        }

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Basic Information updated successfully!'
            ]);
        }
        return redirect()->back()->with('success', 'Basic Information updated successfully!');
    }

    public function socialProfileShow(Employee $employee)
    {
        return view('employee.social_profile.index', compact('employee'));
    }

    public function storeSocialInfo(Request $request, $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || $logged_user->can('store-details-employee') || $logged_user->id == $employee || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3) {
            $request->validate([
                'fb_id' => 'nullable|string|max:255',
                'twitter_id' => 'nullable|string|max:255',
                'linkedIn_id' => 'nullable|string|max:255',
                'whatsapp_id' => 'nullable|string|max:255',
                'research_gate_link' => 'nullable|string|max:255',
                'orchid_id' => 'nullable|string|max:255',
                'google_schoolar' => 'nullable|string|max:255',
                'scopus_id' => 'nullable|string|max:255',
                'academia' => 'nullable|string|max:255',
            ]);

            $data = $request->only([
                'fb_id',
                'twitter_id',
                'linkedIn_id',
                'whatsapp_id',
                'research_gate_link',
                'orchid_id',
                'google_schoolar',
                'scopus_id',
                'academia'
            ]);

            $updated = Employee::where('id', $employee)->update($data);

            $updatedEmployee = Employee::find($employee);

            return response()->json([
                'success' => __('Data is successfully updated'),
                'employee' => $updatedEmployee
            ]);
        }

        return response()->json(['errors' => ['You are not authorized']], 403);
    }

    public function indexProfilePicture(Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            return view('employee.profile_picture.index', compact('employee'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function storeProfilePicture(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if (!$logged_user) {
            return response()->json(['errors' => [__('You are not authorized')]], 403);
        }

        $photo = $request->file('profile_photo') ?: $request->profile_photo;
        $file_name = null;
        $empId = is_object($employee) ? $employee->id : $employee;

        if (isset($photo) && $photo->isValid()) {
            $new_user = $request->employee_username ?: ('emp_' . $empId);
            $cleanUser = preg_replace('/[^A-Za-z0-9_-]/', '', $new_user) ?: 'emp';
            $ext = strtolower($photo->getClientOriginalExtension() ?: 'jpg');
            $file_name = $cleanUser . '_' . time() . '.' . $ext;

            $destDir = public_path('uploads/profile_photos');
            if (!is_dir($destDir)) {
                @mkdir($destDir, 0777, true);
            }

            try {
                $photo->move($destDir, $file_name);
            } catch (\Throwable $t) {
                try {
                    $photo->storeAs('profile_photos', $file_name);
                } catch (\Throwable $t2) {}
            }

            $this->unlink($empId);
            User::whereId($empId)->update(['profile_photo' => $file_name]);

            return response()->json([
                'success' => 'Data is successfully updated',
                'profile_picture' => $file_name,
                'profile_picture_url' => asset('uploads/profile_photos/' . $file_name)
            ]);
        }

        return response()->json(['errors' => [__('Please select a valid image file.')]], 422);
    }

    public function storeSignature(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if (!$logged_user) {
            return response()->json(['errors' => [__('You are not authorized')]], 403);
        }

        $signature = $request->file('signature') ?: $request->signature;
        $file_name = null;
        $empId = is_object($employee) ? $employee->id : $employee;

        if (isset($signature) && $signature->isValid()) {
            $new_user = $request->employee_username ?: ('emp_' . $empId);
            $cleanUser = preg_replace('/[^A-Za-z0-9_-]/', '', $new_user) ?: 'sig';
            $ext = strtolower($signature->getClientOriginalExtension() ?: 'png');
            $file_name = $cleanUser . '_' . time() . '.' . $ext;

            $destDir = public_path('uploads/signatures');
            if (!is_dir($destDir)) {
                @mkdir($destDir, 0777, true);
            }

            try {
                $signature->move($destDir, $file_name);
            } catch (\Throwable $t) {
                try {
                    $signature->storeAs('signatures', $file_name);
                } catch (\Throwable $t2) {}
            }

            $this->unlinkSignature($empId);
            User::whereId($empId)->update(['signature' => $file_name]);

            try {
                \App\Models\EmployeeIdCardSignatory::updateOrCreate(
                    ['employee_id' => $empId],
                    ['holder_signature_path' => 'signatures/' . $file_name]
                );
            } catch (\Throwable $e) {}

            return response()->json([
                'success' => 'Data is successfully updated',
                'signature' => $file_name,
                'signature_url' => asset('uploads/signatures/' . $file_name)
            ]);
        }

        return response()->json(['errors' => [__('Please select a valid signature image file.')]], 422);
    }

    private function unlinkSignature($employee)
    {
        $empId = is_object($employee) ? $employee->id : $employee;
        $user = User::find($empId);
        if ($user && !empty($user->signature)) {
            $signature_path = public_path('uploads/signatures/' . $user->signature);
            if (file_exists($signature_path) && is_file($signature_path)) {
                @unlink($signature_path);
            }
        }
    }

    public function setSalary(Employee $employee)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            return view('employee.salary.index', compact('employee'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function storeSalary(Request $request, $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {

            $validator = Validator::make(
                $request->only(
                    'payslip_type',
                    'basic_salary'
                ),
                [
                    'basic_salary' => 'required|numeric',
                    'payslip_type' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            DB::beginTransaction();
            try {
                Employee::updateOrCreate(['id' => $employee], [
                    'payslip_type' => $request->payslip_type,
                    'basic_salary' => $request->basic_salary
                ]);
                DB::commit();
            } catch (Exception $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            } catch (Throwable $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            }

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')]);
    }

    public function employeesPensionUpdate(Request $request, $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('modify-details-employee') || auth()->user()->role_users_id == 3) {

            $validator = Validator::make(
                $request->only('pension_type', 'pension_amount'),
                [
                    'pension_type' => 'required',
                    'pension_amount' => 'required|numeric',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            DB::beginTransaction();
            try {
                Employee::updateOrCreate(['id' => $employee], [
                    'pension_type' => $request->pension_type,
                    'pension_amount' => $request->pension_amount
                ]);
                DB::commit();
            } catch (Exception $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            } catch (Throwable $e) {
                DB::rollback();
                return response()->json(['error' => $e->getMessage()]);
            }

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function import()
    {
        if (auth()->user()->can('import-employee') || auth()->user()->role_users_id == 3) {
            return view('employee.import');
        }

        return abort(404, __('You are not authorized'));
    }

    public function importPost()
    {
        if (!env('USER_VERIFIED')) {
            $this->setErrorMessage('This feature is disabled for demo!');
            return redirect()->back();
        }

        try {
            Excel::queueImport(new UsersImport(), request()->file('file'));
        } catch (ValidationException $e) {
            $failures = $e->failures();
            return view('employee.importError', compact('failures'));
        }

        $this->setSuccessMessage(__('Imported Successfully'));

        return back();
    }

    public function employeePDF($id)
    {
        $employee = Employee::with('user:id,profile_photo,username', 'college:id,name', 'department:id,department_name', 'designation:id,designation_name', 'officeShift:id,shift_name', 'role:id,name')
            ->where('id', $id)
            ->first()
            ->toArray();

        PDF::setOptions(['dpi' => 10, 'defaultFont' => 'sans-serif', 'tempDir' => storage_path('temp')]);
        $pdf = PDF::loadView('employee.pdf', $employee);
        return $pdf->download('employee.pdf');
    }

    public function storeLeftHandImpression(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if (!$logged_user) {
            return response()->json(['errors' => [__('You are not authorized')]], 403);
        }

        $photo = $request->file('lefthand_impression') ?: $request->lefthand_impression;
        if (!$photo || (method_exists($photo, 'isValid') && !$photo->isValid())) {
            return response()->json(['errors' => [__('Please select a valid left hand impression image.')]], 422);
        }

        $empId = is_object($employee) ? $employee->id : $employee;
        $user = User::find($empId);
        if (!$user) {
            return response()->json(['errors' => [__('User not found.')]], 404);
        }

        $destDir = public_path('uploads/lefthand_impression');
        if (!is_dir($destDir)) {
            @mkdir($destDir, 0777, true);
        }

        if ($user->lefthand_impression && file_exists($destDir . '/' . $user->lefthand_impression)) {
            @unlink($destDir . '/' . $user->lefthand_impression);
        }

        $username = $request->employee_username ?: ($user->username ?: ('emp_' . $empId));
        $cleanUser = preg_replace('/[^A-Za-z0-9_-]/', '', $username) ?: 'left_hand';
        $ext = strtolower(method_exists($photo, 'getClientOriginalExtension') ? ($photo->getClientOriginalExtension() ?: 'png') : 'png');
        $file_name = $cleanUser . '_' . time() . '.' . $ext;

        try {
            if (method_exists($photo, 'move')) {
                $photo->move($destDir, $file_name);
            } else {
                $photo->storeAs('lefthand_impression', $file_name);
            }
        } catch (\Throwable $t) {
            try {
                $photo->storeAs('lefthand_impression', $file_name);
            } catch (\Throwable $t2) {}
        }

        $user->lefthand_impression = $file_name;
        $user->save();

        try {
            $emp = \App\Models\Employee::find($empId);
            if ($emp) {
                $emp->lefthand_impression = $file_name;
                $emp->save();
            }
        } catch (\Exception $e) {}

        return response()->json([
            'success' => __('Left hand impression updated successfully.'),
            'lefthand_impression' => $file_name,
            'lefthand_impressions' => $file_name,
            'image_url' => asset('uploads/lefthand_impression/' . $file_name),
        ]);
    }

    public function storeRightHandImpression(Request $request, $employee)
    {
        $logged_user = auth()->user();
        if (!$logged_user) {
            return response()->json(['errors' => [__('You are not authorized')]], 403);
        }

        $photo = $request->file('righthand_impression') ?: $request->righthand_impression;
        if (!$photo || (method_exists($photo, 'isValid') && !$photo->isValid())) {
            return response()->json(['errors' => [__('Please select a valid right hand impression image.')]], 422);
        }

        $empId = is_object($employee) ? $employee->id : $employee;
        $user = User::find($empId);
        if (!$user) {
            return response()->json(['errors' => [__('User not found.')]], 404);
        }

        $destDir = public_path('uploads/righthand_impression');
        if (!is_dir($destDir)) {
            @mkdir($destDir, 0777, true);
        }

        if ($user->righthand_impression && file_exists($destDir . '/' . $user->righthand_impression)) {
            @unlink($destDir . '/' . $user->righthand_impression);
        }

        $username = $request->employee_username ?: ($user->username ?: ('emp_' . $empId));
        $cleanUser = preg_replace('/[^A-Za-z0-9_-]/', '', $username) ?: 'right_hand';
        $ext = strtolower(method_exists($photo, 'getClientOriginalExtension') ? ($photo->getClientOriginalExtension() ?: 'png') : 'png');
        $file_name = $cleanUser . '_' . time() . '.' . $ext;

        try {
            if (method_exists($photo, 'move')) {
                $photo->move($destDir, $file_name);
            } else {
                $photo->storeAs('righthand_impression', $file_name);
            }
        } catch (\Throwable $t) {
            try {
                $photo->storeAs('righthand_impression', $file_name);
            } catch (\Throwable $t2) {}
        }

        $user->righthand_impression = $file_name;
        $user->save();

        try {
            $emp = \App\Models\Employee::find($empId);
            if ($emp) {
                $emp->righthand_impression = $file_name;
                $emp->save();
            }
        } catch (\Exception $e) {}

        return response()->json([
            'success' => __('Right hand impression updated successfully.'),
            'righthand_impression' => $file_name,
            'righthand_impressions' => $file_name,
            'image_url' => asset('uploads/righthand_impression/' . $file_name),
        ]);
    }

    /**
     * Upload & Save Relieving Letter, Relieving Date, and Remarks
     * - Teaching Permanent: Relieving Date becomes Retirement Date (exit_date)
     * - Non-Teaching & other categories: Relieving Date becomes Terms End Date (term_end_date)
     */
    public function uploadRelievingLetter(Request $request)
    {
        $logged_user = auth()->user();
        if (!$logged_user || (!$logged_user->can('store-details-employee') && !$logged_user->can('edit-details-employee') && $logged_user->role_users_id != 3 && $logged_user->role_users_id != 1)) {
            return response()->json(['success' => false, 'message' => __('You are not authorized to perform this action.')], 403);
        }

        $validator = Validator::make($request->all(), [
            'employee_id' => 'required|exists:employees,id',
            'relieving_letter' => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:5120',
            'relieving_date' => 'nullable',
            'relieving_remarks' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()->all()]);
        }

        $employee = Employee::with(['employeeType', 'status'])->find($request->employee_id);
        if (!$employee) {
            return response()->json(['success' => false, 'message' => __('Employee not found.')], 404);
        }

        // 1. File Upload
        if ($request->hasFile('relieving_letter')) {
            $file = $request->file('relieving_letter');
            $ext = strtolower($file->getClientOriginalExtension());
            $filename = 'relieving_' . $employee->id . '_' . time() . '.' . $ext;
            $destinationPath = public_path('uploads/relieving_letters');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }
            if (!empty($employee->relieving_letter)) {
                $oldFile = $destinationPath . '/' . $employee->relieving_letter;
                if (file_exists($oldFile)) {
                    @unlink($oldFile);
                }
            }
            $file->move($destinationPath, $filename);
            $employee->relieving_letter = $filename;
        }

        // 2. Relieving Date & Business Logic
        if ($request->filled('relieving_date')) {
            $formattedDate = $this->parseDateForStorage($request->relieving_date);
            $employee->relieving_date = $formattedDate;

            // Check if Teaching + Permanent
            $isTeaching = false;
            if ($employee->employeeType && stripos($employee->employeeType->name, 'Teaching') !== false && stripos($employee->employeeType->name, 'Non') === false) {
                $isTeaching = true;
            } elseif ($employee->employee_type_id == 1) {
                $isTeaching = true;
            }

            $statusTitle = $employee->status ? strtolower(trim($employee->status->status_title)) : '';
            $isPermanent = (in_array($statusTitle, ['permanent', 'regular', 'pay-pension']) || in_array($employee->status_id, [13, 14, 15, 16]));

            if ($isTeaching && $isPermanent) {
                // Teaching Permanent: Relieving date becomes Retirement Date
                $employee->exit_date = $formattedDate;
            } else {
                // Non-Teaching & other categories: Relieving date becomes Terms End Date
                $employee->term_end_date = $formattedDate;
                $employee->exit_date = $formattedDate;
            }
            $employee->is_active = 0; // mark relieved / retired
        }

        // 3. Remarks
        if ($request->has('relieving_remarks')) {
            $employee->relieving_remarks = $request->relieving_remarks;
        }

        $employee->save();

        return response()->json([
            'success' => true,
            'message' => __('Relieving Letter and relieving details updated successfully!'),
            'employee_id' => $employee->id,
            'relieving_letter' => $employee->relieving_letter,
            'relieving_date' => $employee->relieving_date,
            'exit_date' => $employee->exit_date,
            'term_end_date' => $employee->term_end_date,
        ]);
    }
}