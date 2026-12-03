<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\company;
use App\Models\College;
use App\Models\department;
use App\Models\designation;
use App\Models\DocumentType;
use App\Models\Employee;
use App\Models\EmployeeLeaveHistory;
use App\Models\EmployeeLeaveTypeDetail;
use App\Models\ExpenseType;
use App\Models\FinanceBankCash;
use App\Models\FinanceDeposit;
use App\Models\FinanceExpense;
use App\Models\FinanceTransaction;
use App\Models\leave;
use App\Models\Project;
use App\Models\Task;
use App\Models\Payslip;
use App\Models\Resignation;
use App\Models\subCategory;
use App\Models\TrainingList;
use Carbon\Carbon;
use DateInterval;
use DatePeriod;
use DateTime;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Color;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;


class ReportController extends Controller
{

    public function payslip(Request $request)
    {
        $logged_user = auth()->user();
        $companies = company::all();
        $selected_date = empty($request->filter_month_year) ? now()->format('F-Y') : $request->filter_month_year;

        if ($logged_user->can('report-payslip')) {
            if (request()->ajax()) {
                if (!empty($request->filter_employee)) {
                    $payslips = DB::table('payslips')
                        ->join('employees', 'payslips.employee_id', '=', 'employees.id')
                        ->where('employees.id', $request->filter_employee)
                        ->where('payslips.month_year', $selected_date)
                        ->select(
                            'payslips.id',
                            'payslips.net_salary',
                            'payslips.month_year',
                            'payslips.payment_type',
                            'payslips.created_at',
                            'employees.id',
                            'employees.first_name',
                            'employees.last_name'
                        )
                        ->where('payslips.is_closed', 1)
                        ->get();
                } elseif (!empty($request->filter_company)) {
                    $payslips = DB::table('payslips')
                        ->join('employees', 'payslips.employee_id', '=', 'employees.id')
                        ->where('employees.company_id', $request->filter_company)
                        ->where('payslips.month_year', $selected_date)
                        ->select(
                            'payslips.id',
                            'payslips.net_salary',
                            'payslips.month_year',
                            'payslips.payment_type',
                            'payslips.created_at',
                            'employees.id',
                            'employees.first_name',
                            'employees.last_name'
                        )
                        ->where('payslips.is_closed', 1)
                        ->get();
                } else {
                    $payslips = DB::table('payslips')
                        ->join('employees', 'payslips.employee_id', '=', 'employees.id')
                        ->where('payslips.month_year', $selected_date)
                        ->select(
                            'payslips.id',
                            'payslips.net_salary',
                            'payslips.month_year',
                            'payslips.payment_type',
                            'payslips.created_at',
                            'employees.id',
                            'employees.first_name',
                            'employees.last_name'
                        )
                        ->where('payslips.is_closed', 1)
                        ->get();
                }


                return datatables()->of($payslips)
                    ->addColumn('employee_name', function ($row) {
                        return $row->first_name . ' ' . $row->last_name;
                    })
                    ->addColumn('created_at', function ($row) {
                        return Carbon::parse($row->created_at)->format(env('Date_Format'));
                    })
                    ->make(true);
            }

            return view('report.payslip_report', compact('companies'));
        }

        return abort('403', __('You are not authorized'));
    }

    public function attendance(Request $request)
    {
        $logged_user = auth()->user();

        $companies = Company::all('id', 'company_name');

        $start_date = Carbon::parse($request->filter_start_date)->format('Y-m-d') ?? '';
        $end_date = Carbon::parse($request->filter_end_date)->format('Y-m-d') ?? '';


        if ($logged_user->can('report-attendance')) {
            if (request()->ajax()) {
                if ($request->employee_id) {
                    $employee = Employee::with([
                        'officeShift',
                        'employeeAttendance' => function ($query) use ($start_date, $end_date) {
                            $query->whereBetween('attendance_date', [$start_date, $end_date]);
                        },
                        'employeeLeave' => function ($query) use ($start_date, $end_date) {
                            $query->where('start_date', '>=', $start_date)
                                ->where('end_date', '<=', $end_date);
                        },
                        'company:id,company_name',
                        'company.companyHolidays' => function ($query) use ($start_date, $end_date) {
                            $query->where('start_date', '>=', $start_date)
                                ->where('end_date', '<=', $end_date);
                        }
                    ])
                        ->select('id', 'company_id', 'first_name', 'last_name', 'office_shift_id')->findOrFail($request->employee_id);


                    $all_attendances_array = $employee->employeeAttendance->groupBy('attendance_date')->toArray();


                    $leaves = $employee->employeeLeave;

                    $shift = $employee->officeShift;

                    $holidays = $employee->company->companyHolidays;


                    $begin = new DateTime($start_date);
                    $end = new DateTime($end_date);
                    $end->modify('+1 day');

                    $interval = DateInterval::createFromDateString('1 day');
                    $period = new DatePeriod($begin, $interval, $end);

                    $date_range = [];
                    foreach ($period as $dt) {
                        $date_range[] = $dt->format(env('Date_Format'));
                    }
                } else {
                    $date_range = [];
                    $employee = null;
                    $all_attendances_array = null;
                    $leaves = null;
                    $holidays = null;
                    $shift = null;
                }


                return datatables()->of($date_range)
                    ->setRowId(function ($row) use ($employee) {
                        return $employee->id;
                    })
                    ->addColumn('employee_name', function ($row) use ($employee) {
                        return $employee->full_name;
                    })
                    ->addColumn('company', function ($row) use ($employee) {
                        return $employee->company->company_name;
                    })
                    ->addColumn('attendance_date', function ($row) {
                        return Carbon::parse($row)->format(env('Date_Format'));
                    })
                    ->addColumn('attendance_status', function ($row) use ($all_attendances_array, $leaves, $holidays, $shift) {
                        $day = strtolower(Carbon::parse($row)->format('l')) . '_in';

                        if (is_null($shift->$day)) {
                            return __('Off Day');
                        }

                        if (array_key_exists($row, $all_attendances_array)) {
                            return trans('file.present');
                        } else {
                            foreach ($leaves as $leave) {
                                if ($leave->start_date <= $row && $leave->end_date >= $row) {
                                    return __('On Leave');
                                }
                            }
                            foreach ($holidays as $holiday) {
                                if ($holiday->start_date <= $row && $holiday->end_date >= $row) {
                                    return __('On Holiday');
                                }
                            }

                            return trans('Absent');
                        }
                    })
                    ->addColumn('clock_in', function ($row) use ($all_attendances_array) {
                        if (array_key_exists($row, $all_attendances_array)) {

                            $first = current($all_attendances_array[$row])['clock_in'];

                            return $first;
                        } else {
                            return '---';
                        }
                    })
                    ->addColumn('clock_out', function ($row) use ($all_attendances_array) {
                        if (array_key_exists($row, $all_attendances_array)) {

                            $last = end($all_attendances_array[$row])['clock_out'];

                            return $last;
                        } else {
                            return '---';
                        }
                    })
                    ->addColumn('total_work', function ($row) use ($all_attendances_array) {
                        if (array_key_exists($row, $all_attendances_array)) {

                            $total = 0;
                            foreach ($all_attendances_array[$row] as $all_attendance_item) {
                                sscanf($all_attendance_item['total_work'], '%d:%d', $hour, $min);
                                $total += $hour * 60 + $min;
                            }
                            if ($h = floor($total / 60)) {
                                $total %= 60;
                            }

                            return sprintf('%02d:%02d', $h, $total);
                        } else {
                            return '---';
                        }
                    })
                    ->make(true);
            }

            return view('report.attendance_report', compact('companies'));
        }

        return abort('403', __('You are not authorized'));
    }

    public function award(Request $request)
    {
        $logged_user = auth()->user();

        // dd($request->all());
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {

            $date_of_award = $request->filter_date_of_award ? Carbon::parse($request->filter_date_of_award)->format('Y-m-d') : null;

            if (auth()->user()->role_users_id == 3) {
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
                    ->when($date_of_award, fn($q) => $q->where('date_of_award', '>=', $date_of_award))
                    ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                    // ->where('award_details.status', 1)
                    ->orderBy('award_details.id', 'DESC')
                    ->get();
            } else {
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
                    ->select([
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
                    ])
                    // ->where('award_details.status', 1)
                    ->when($date_of_award, fn($q) => $q->where('date_of_award', '>=', $date_of_award))
                    ->where('employees.college_id', $request->college_id)
                    ->orderByDesc('award_details.id')
                    ->get();
            }


            return datatables()->of($award_details)
                ->addColumn('employee', function ($row) {
                    return $row->prefix_name . ' ' . $row->first_name . ' ' . $row->last_name;
                })
                ->addColumn('approver', function ($row) {
                    return $row->approver_prefix_name . ' ' . $row->approver_first_name . ' ' . $row->approver_last_name;
                })
                ->addColumn('date_of_award', function ($row) {
                    return $row->date_of_award;
                })
                ->rawColumns(['employee', 'approver', 'date_of_award'])
                ->make(true);
        }

        return view('report.award_report', compact('colleges'));
    }
    public function training(Request $request)
    {
        $logged_user = auth()->user();


        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {

            $start_date = $request->filter_start_date ? Carbon::parse($request->filter_start_date)->format('Y-m-d') : null;
            $end_date = $request->filter_end_date ? Carbon::parse($request->filter_end_date)->format('Y-m-d') : null;

            if (auth()->user()->role_users_id == 3) {
                $trainings = DB::table('traning_details')
                    ->leftJoin('employees as approver', 'traning_details.approved_rejected_by', '=', 'approver.id')
                    ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
                    ->leftJoin('employees', 'traning_details.user_id', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                    ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                    ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                    ->leftJoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
                    ->leftJoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
                    ->leftJoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
                    ->leftJoin('platforms', 'traning_details.platform', '=', 'platforms.id')
                    ->select([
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

                        'approver_prefix.prefix_name as approver_prefix_name',
                        'approver.first_name as approver_first_name',
                        'approver.last_name as approver_last_name'
                    ])
                    // ->where('traning_details.status', 1)
                    ->when($start_date, fn($q) => $q->where('start_date', '>=', $start_date))
                    ->when($end_date, fn($q) => $q->where('end_date', '<=', $end_date))
                    ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                    ->orderByDesc('traning_details.id')
                    ->get();
            } else {
                $trainings = DB::table('traning_details')
                    ->leftJoin('employees as approver', 'traning_details.approved_rejected_by', '=', 'approver.id')
                    ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
                    ->leftJoin('employees', 'traning_details.user_id', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                    ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                    ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                    ->leftJoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
                    ->leftJoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
                    ->leftJoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
                    ->leftJoin('platforms', 'traning_details.platform', '=', 'platforms.id')
                    ->select([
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

                        'approver_prefix.prefix_name as approver_prefix_name',
                        'approver.first_name as approver_first_name',
                        'approver.last_name as approver_last_name'
                    ])
                    // ->where('traning_details.status', 1)
                    ->when($start_date, fn($q) => $q->where('start_date', '>=', $start_date))
                    ->when($end_date, fn($q) => $q->where('end_date', '<=', $end_date))
                    ->where('employees.college_id', $request->college_id)
                    ->orderByDesc('traning_details.id')
                    ->get();
            }


            return datatables()->of($trainings)
                ->addColumn('employee', function ($row) {
                    return $row->prefix_name . ' ' . $row->first_name . ' ' . $row->last_name;
                })
                ->addColumn('approver', function ($row) {
                    return $row->approver_prefix_name . ' ' . $row->approver_first_name . ' ' . $row->approver_last_name;
                })
                ->addColumn('training_duration', function ($row) {
                    return $row->start_date . ' to ' . $row->end_date;
                })
                ->rawColumns(['employee', 'approver', 'training_duration'])
                ->make(true);
        }

        return view('report.training_report', compact('colleges'));
    }


    public function employees(Request $request)
    {

        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
            $designations = designation::all('id', 'designation_name');
        } else {
            $colleges = College::all('id', 'name');
            $designations = designation::all('id', 'designation_name');
        }

        if (request()->ajax()) {
            if (!empty($request->designation_id)) {
                if (auth()->user()->role_users_id == 3) {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('designation_id', $request->designation_id)
                        ->whereIn('college_id', explode(',', auth()->user()->college_id))
                        ->where('is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('designation_id', $request->designation_id)
                        ->where('is_active', 1)
                        ->get();
                }
            } elseif (!empty($request->department_id)) {
                if (auth()->user()->role_users_id == 3) {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('department_id', $request->department_id)
                        ->whereIn('college_id', explode(',', auth()->user()->college_id))
                        ->where('is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('department_id', $request->department_id)
                        ->where('is_active', 1)
                        ->get();
                }
            } elseif (!empty($request->college_id)) {
                if (auth()->user()->role_users_id == 3) {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('college_id', $request->college_id)
                        ->whereIn('college_id', explode(',', auth()->user()->college_id))
                        ->where('is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::with(
                        'college:id,name',
                        'user:id,username',
                        'department:id,department_name',
                        'designation:id,designation_name'
                    )
                        ->where('college_id', $request->college_id)
                        ->where('is_active', 1)
                        ->get();
                }
            } else {
                if ($request->college_id == 0 || $request->department_id == 0 || $request->designation_id == 0) {

                    if (auth()->user()->role_users_id == 3) {
                        $employees = Employee::with(
                            'college:id,name',
                            'user:id,username',
                            'department:id,department_name',
                            'designation:id,designation_name'
                        )
                            ->where('is_active', 1)
                            ->whereIn('college_id', explode(',', auth()->user()->college_id))
                            ->get();
                    } else {
                        $employees = Employee::with(
                            'college:id,name',
                            'user:id,username',
                            'department:id,department_name',
                            'designation:id,designation_name'
                        )
                            ->where('is_active', 1)
                            ->get();
                    }
                } else {

                    $employees = collect();
                }
            }


            return datatables()->of($employees)
                ->setRowId(function ($employee) {
                    return $employee->id;
                })
                ->addColumn('username', function ($row) {
                    return $username = $row->user->username ?? '---';
                })
                ->addColumn('name', function ($row) {
                    return $row->full_name ?? '';
                })
                ->addColumn('college', function ($row) {
                    return $row->college->name ?? '';
                })
                ->addColumn('department', function ($row) {
                    return $row->department->department_name ?? '';
                })
                ->addColumn('designation', function ($row) {
                    return $row->designation->designation_name ?? '';
                })
                ->make(true);
        }

        return view('report.employees_report', compact('colleges', 'designations'));
    }

    public function employee_acp_amcp_report(Request $request)
    {
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::select('id', 'name')->get();
        }

        if ($request->ajax()) {

            // 🔴 Default empty
            $employees = collect();

            $query = Employee::with(
                'college:id,name',
                'user:id,username',
                'department:id,department_name',
                'designation:id,designation_name'
            )->where('is_active', 1);

            // 🔐 Role restriction
            if (auth()->user()->role_users_id == 3) {
                $query->whereIn('college_id', explode(',', auth()->user()->college_id));
            }

            if (!empty($request->employee_id)) {
                $query->where('id', $request->employee_id);
                $employees = $query->get();
            } elseif (!empty($request->department_id)) {
                $query->where('department_id', $request->department_id);
                $employees = $query->get();
            } elseif (!empty($request->college_id)) {
                $query->where('college_id', $request->college_id);
                $employees = $query->get();
            }

            return datatables()->of($employees)
                ->addIndexColumn()
                ->addColumn('username', fn($row) => $row->user->username ?? '---')
                ->addColumn('name', fn($row) => $row->full_name ?? '')
                ->addColumn('college', fn($row) => $row->college->name ?? '')
                ->addColumn('department', fn($row) => $row->department->department_name ?? '')
                ->addColumn('designation', fn($row) => $row->designation->designation_name ?? '')
                ->make(true);
        }

        return view('report.employee_acp_amcp_report', compact('colleges'));
    }


    // College → Department
    public function acp_amcp_getDepartments(Request $request)
    {
        $departments = DB::table('departments')
            ->where('college_id', $request->college_id)
            ->get();

        return response()->json($departments);
    }

    // College + Department → Employee
    public function acp_amcp_getEmployees(Request $request)
    {

        $employees = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
            )
            ->where('college_id', $request->college_id)
            ->where('department_id', $request->department_id)
            ->where('employee_type_id', 2)
            ->get();

        return response()->json($employees);
    }

    public function employee_acp_macp_application_form_details($id)
    {
        $logged_user = auth()->user();


        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('employee_acp_macp_details', 'employees.id', '=', 'employee_acp_macp_details.employee_id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')

            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_types.name as employee_category',
                'statuses.status_title as nature_of_employment',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',

                'employee_acp_macp_details.first_designation_and_salary',
                'employee_acp_macp_details.have_you_felt_inclined_to_take_regular_promotion',
                'employee_acp_macp_details.regular_promotion_willingness_date',
                'employee_acp_macp_details.date_of_consent_for_regular_promotion',


                'employee_acp_macp_details.first_financial_upgradation_pay_scale',
                'employee_acp_macp_details.first_financial_upgradation_accept_date',
                'employee_acp_macp_details.first_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.second_financial_upgradation_pay_scale',
                'employee_acp_macp_details.second_financial_upgradation_accept_date',
                'employee_acp_macp_details.second_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.third_financial_upgradation_pay_scale',
                'employee_acp_macp_details.third_financial_upgradation_accept_date',
                'employee_acp_macp_details.third_financial_upgradation_pay_in_pay_scale',

            )
            ->where('employee_acp_macp_details.employee_id', $id)
            ->first();
        // dd($employee_data);

        $complains = DB::table('empoyee_acp_macp_complain_details')->where('employee_id', $id)->get();
        $increments = DB::table('empoyee_acp_macp_increment_details')->where('employee_id', $id)->get();




        return view('report.employee-application-form-report', compact('employee_data', 'complains', 'increments'));
    }


    public function employee_acp_macp_establishment_department_certificate_details($id)
    {
        $logged_user = auth()->user();


        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('employee_acp_macp_details', 'employees.id', '=', 'employee_acp_macp_details.employee_id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')

            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_types.name as employee_category',
                'statuses.status_title as nature_of_employment',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',

                'employee_acp_macp_details.first_designation_and_salary',
                'employee_acp_macp_details.have_you_felt_inclined_to_take_regular_promotion',
                'employee_acp_macp_details.regular_promotion_willingness_date',
                'employee_acp_macp_details.date_of_consent_for_regular_promotion',


                'employee_acp_macp_details.first_financial_upgradation_pay_scale',
                'employee_acp_macp_details.first_financial_upgradation_accept_date',
                'employee_acp_macp_details.first_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.second_financial_upgradation_pay_scale',
                'employee_acp_macp_details.second_financial_upgradation_accept_date',
                'employee_acp_macp_details.second_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.third_financial_upgradation_pay_scale',
                'employee_acp_macp_details.third_financial_upgradation_accept_date',
                'employee_acp_macp_details.third_financial_upgradation_pay_in_pay_scale',

            )
            ->where('employee_acp_macp_details.employee_id', $id)
            ->first();
        // dd($employee_data);

        $complains = DB::table('empoyee_acp_macp_complain_details')->where('employee_id', $id)->get();
        $increments = DB::table('empoyee_acp_macp_increment_details')->where('employee_id', $id)->get();




        return view('report.establishment-department-certificate-report', compact('employee_data', 'complains', 'increments'));
    }


    public function employee_acp_macp_financial_officer_approval_details($id)
    {
        $logged_user = auth()->user();


        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('employee_acp_macp_details', 'employees.id', '=', 'employee_acp_macp_details.employee_id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')

            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_types.name as employee_category',
                'statuses.status_title as nature_of_employment',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',

                'employee_acp_macp_details.first_designation_and_salary',
                'employee_acp_macp_details.have_you_felt_inclined_to_take_regular_promotion',
                'employee_acp_macp_details.regular_promotion_willingness_date',
                'employee_acp_macp_details.date_of_consent_for_regular_promotion',


                'employee_acp_macp_details.first_financial_upgradation_pay_scale',
                'employee_acp_macp_details.first_financial_upgradation_accept_date',
                'employee_acp_macp_details.first_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.second_financial_upgradation_pay_scale',
                'employee_acp_macp_details.second_financial_upgradation_accept_date',
                'employee_acp_macp_details.second_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.third_financial_upgradation_pay_scale',
                'employee_acp_macp_details.third_financial_upgradation_accept_date',
                'employee_acp_macp_details.third_financial_upgradation_pay_in_pay_scale',

            )
            ->where('employee_acp_macp_details.employee_id', $id)
            ->first();
        // dd($employee_data);

        $complains = DB::table('empoyee_acp_macp_complain_details')->where('employee_id', $id)->get();
        $increments = DB::table('empoyee_acp_macp_increment_details')->where('employee_id', $id)->get();




        return view('report.financial-officer-approval-report', compact('employee_data', 'complains', 'increments'));
    }

    public function employee_acp_macp_appointment_officer_approval_details($id)
    {
        $logged_user = auth()->user();


        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('employee_acp_macp_details', 'employees.id', '=', 'employee_acp_macp_details.employee_id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')

            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_types.name as employee_category',
                'statuses.status_title as nature_of_employment',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',

                'employee_acp_macp_details.first_designation_and_salary',
                'employee_acp_macp_details.have_you_felt_inclined_to_take_regular_promotion',
                'employee_acp_macp_details.regular_promotion_willingness_date',
                'employee_acp_macp_details.date_of_consent_for_regular_promotion',


                'employee_acp_macp_details.first_financial_upgradation_pay_scale',
                'employee_acp_macp_details.first_financial_upgradation_accept_date',
                'employee_acp_macp_details.first_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.second_financial_upgradation_pay_scale',
                'employee_acp_macp_details.second_financial_upgradation_accept_date',
                'employee_acp_macp_details.second_financial_upgradation_pay_in_pay_scale',


                'employee_acp_macp_details.third_financial_upgradation_pay_scale',
                'employee_acp_macp_details.third_financial_upgradation_accept_date',
                'employee_acp_macp_details.third_financial_upgradation_pay_in_pay_scale',

            )
            ->where('employee_acp_macp_details.employee_id', $id)
            ->first();
        // dd($employee_data);

        $complains = DB::table('empoyee_acp_macp_complain_details')->where('employee_id', $id)->get();
        $increments = DB::table('empoyee_acp_macp_increment_details')->where('employee_id', $id)->get();




        return view('report.appointment-officer-approval-report', compact('employee_data', 'complains', 'increments'));
    }

    public function employee_bio_data($id)
    {
        $logged_user = auth()->user();


        $employee_data = DB::table('employees')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
            ->leftjoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftjoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftjoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->where('employees.id', $id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name',
                'gradepays.grade_pay_level',
                'gradepays.grade_pay_band',
                'gradepayvalues.gradepayvalue_name',
                'users.profile_photo',
                'disciplines.discipline_name',
                'statuses.status_title',
                'employee_types.name as employee_type_name',
                'category.name as category_name',
                'subcategory.name as subcategory_name',

            )
            ->first();
        // dd($employee_data);



        return view('report.employee-bio-data', compact('employee_data'));
    }

    public function employee_family_details($id)
    {
        $logged_user = auth()->user();


        $employee_nominee = DB::table('employee_nominee')
            ->where('employee_id', $id)
            ->get([
                'nominee_name',
                'nominee_gender',
                'nominee_relation',
                'nominee_aadhar_no',
                'aadhar_document',
                'nominee_pan_no',
                'pan_document',
                'nominee_epic_no',
                'epic_document',
                'nominee_dob',
                'nominee_mobile_no',
                'nominee_share',
                'pwbd',
                'address',
            ])
            ->map(function ($nominee) {
                $nominee->nominee_dob = $nominee->nominee_dob
                    ? Carbon::parse($nominee->nominee_dob)->format('d-m-Y')
                    : '';
                return $nominee;
            });



        return view('report.employee-family-details', compact('employee_nominee'));
    }

    public function employee_nominee_details($id)
    {
        $logged_user = auth()->user();


        $employee_nominee = DB::table('employee_nominee')
            ->where('employee_id', $id)
            ->get([
                'nominee_name',
                'nominee_gender',
                'nominee_relation',
                'nominee_aadhar_no',
                'aadhar_document',
                'nominee_pan_no',
                'pan_document',
                'nominee_epic_no',
                'epic_document',
                'nominee_dob',
                'nominee_mobile_no',
                'nominee_share',
                'pwbd',
                'address',
            ])
            ->map(function ($nominee) {
                $nominee->nominee_dob = $nominee->nominee_dob
                    ? Carbon::parse($nominee->nominee_dob)->format('d-m-Y')
                    : '';
                return $nominee;
            });



        return view('report.employee-nominee-details-report', compact('employee_nominee'));
    }

    public function employee_death_cum_retirement_gratuity_details($id)
    {
        $logged_user = auth()->user();


        $employee_nominee = DB::table('employee_nominee')
            ->where('employee_id', $id)
            ->where('death_cum_retirement_gratuity', 'Yes')
            ->get([
                'nominee_name',
                'nominee_gender',
                'nominee_relation',
                'nominee_aadhar_no',
                'aadhar_document',
                'nominee_pan_no',
                'pan_document',
                'nominee_epic_no',
                'epic_document',
                'nominee_dob',
                'nominee_mobile_no',
                'nominee_share',
                'pwbd',
                'address',
                'death_cum_retirement_gratuity',
                'death_cum_retirement_gratuity_share',
            ])
            ->map(function ($nominee) {
                $nominee->nominee_dob = $nominee->nominee_dob
                    ? Carbon::parse($nominee->nominee_dob)->format('d-m-Y')
                    : '';
                return $nominee;
            });



        return view('report.employee-death-cum-retirement-gratuity-report', compact('employee_nominee'));
    }


    public function employee_non_teaching_single_report($id)
    {
        $logged_user = auth()->user();


        $employee_data = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->select(
                'employees.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
            )
            ->where('employees.id', $id)
            ->first();



        return view('report.employee-non-teaching-single-report', compact('employee_data'));
    }



    public function resignation(Request $request)
    {
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {

            $resignation_date = $request->filter_resignation_date ? Carbon::parse($request->filter_resignation_date)->format('Y-m-d') : null;

            if (auth()->user()->role_users_id == 3) {
                $resignation_details = Resignation::with('college', 'employee', 'department', 'employee.employeeType')
                    ->when($resignation_date, fn($q) => $q->where('resignation_date', '>=', $resignation_date))
                    ->whereIn('college_id', explode(',', auth()->user()->college_id))
                    ->where('status', 1)
                    ->orderBy('id', 'DESC')
                    ->get();
            } else {
                $resignation_details = Resignation::with('college', 'employee', 'department', 'employee.employeeType')
                    ->when($resignation_date, fn($q) => $q->where('resignation_date', '>=', $resignation_date))
                    ->where('college_id', $request->college_id)
                    ->where('status', 1)
                    ->orderBy('id', 'DESC')
                    ->get();
            }

            return datatables()->of($resignation_details)
                ->setRowId(function ($resignation) {
                    return $resignation->id;
                })
                ->addColumn('college', function ($row) {
                    return $row->college->name ?? '';
                })
                ->addColumn('department', function ($row) {
                    return $row->department->department_name ?? '';
                })
                ->addColumn('employee', function ($row) {
                    $employeeName = $row->employee->full_name ?? '';
                    $employeeTypeName = $row->employee->employeeType->name ?? '';
                    return $employeeName . ' (' . $employeeTypeName . ')';
                })
                // HOD Approved Date
                ->addColumn('hod_approved_date', function ($row) {
                    return $row->hod_approved_date ? \Carbon\Carbon::parse($row->hod_approved_date)->format('d-m-Y') : '';
                })
                // Dean Approved Date
                ->addColumn('dean_approved_date', function ($row) {
                    return $row->dean_approved_date ? \Carbon\Carbon::parse($row->dean_approved_date)->format('d-m-Y') : '';
                })
                // CPO/Registrar Approved Date (show CPO if exists, else Registrar)
                ->addColumn('cpo_registrar_approved_date', function ($row) {
                    if ($row->cpo_approved_date) {
                        return \Carbon\Carbon::parse($row->cpo_approved_date)->format('d-m-Y');
                    } elseif ($row->registrar_approved_date) {
                        return \Carbon\Carbon::parse($row->registrar_approved_date)->format('d-m-Y');
                    }
                    return '';
                })
                // VC Approved Date
                ->addColumn('vc_approved_date', function ($row) {
                    return $row->vc_approved_date ? \Carbon\Carbon::parse($row->vc_approved_date)->format('d-m-Y') : '';
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('report.resignation_report', compact('colleges'));
    }
    public function warning(Request $request)
    {
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {

            $warning_date = $request->filter_warning_date ? Carbon::parse($request->filter_warning_date)->format('Y-m-d') : null;

            if (auth()->user()->role_users_id == 3) {
                $warnings_query = DB::table('warnings')
                    ->join('employees', 'warnings.warning_to', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
                    ->join('warnings_type', 'warnings.warning_type', '=', 'warnings_type.id')
                    ->select(
                        'warnings.*',
                        'colleges.name as college_name',
                        'warnings_type.warning_title as warnings_type_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->when($warning_date, fn($q) => $q->where('warning_date', '>=', $warning_date))
                    ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                    ->orderBy('id', 'DESC');
            } else {
                $warnings_query = DB::table('warnings')
                    ->join('employees', 'warnings.warning_to', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
                    ->join('warnings_type', 'warnings.warning_type', '=', 'warnings_type.id')
                    ->select(
                        'warnings.*',
                        'colleges.name as college_name',
                        'warnings_type.warning_title as warnings_type_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->when($warning_date, fn($q) => $q->where('warning_date', '>=', $warning_date))
                    ->where('college_id', $request->college_id)
                    ->orderBy('id', 'DESC');
            }

            $warnings_data = $warnings_query->get();

            if ($warnings_data->isEmpty()) {
                return datatables()->of(collect([]))->make(true);
            }


            foreach ($warnings_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }


            return datatables()->of($warnings_data)
                ->setRowId(function ($warnings) {
                    return $warnings->id;
                })
                ->addColumn('college', function ($row) {
                    return $row->college_name ?? ' ';
                })
                ->addColumn('warning_to', function ($row) {
                    return $row->employee_name ?? ' ';
                })
                ->addColumn('other_consulting_officer', function ($row) {
                    return $row->designation_names ?? ' ';
                })
                ->addColumn('warnings_type_name', function ($row) {
                    return $row->warnings_type_name ?? ' ';
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('report.warning_report', compact('colleges'));
    }
    public function termination(Request $request)
    {
        $logged_user = auth()->user();
        // dd($request->all());
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {

            $termination_date = $request->filter_termination ? Carbon::parse($request->filter_termination)->format('Y-m-d') : null;

            if (auth()->user()->role_users_id == 3) {
                $terminations_query = DB::table('terminations')
                    ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
                    ->join('termination_types', 'terminations.termination_type', '=', 'termination_types.id')
                    ->select(
                        'terminations.*',
                        'colleges.name as college_name',
                        'termination_types.termination_title as termination_type_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->when($termination_date, fn($q) => $q->where('termination_date', '>=', $termination_date))
                    ->whereIn('employees.company_id', explode(',', auth()->user()->college_id))
                    ->orderBy('id', 'DESC');
            } else {
                $terminations_query = DB::table('terminations')
                    ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
                    ->join('termination_types', 'terminations.termination_type', '=', 'termination_types.id')
                    ->select(
                        'terminations.*',
                        'colleges.name as college_name',
                        'termination_types.termination_title as termination_type_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->when($termination_date, fn($q) => $q->where('termination_date', '>=', $termination_date))
                    ->where('company_id', $request->college_id)
                    ->orderBy('id', 'DESC');
            }

            $terminations_data = $terminations_query->get();


            if ($terminations_data->isEmpty()) {
                return datatables()->of(collect([]))->make(true);
            }


            foreach ($terminations_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }

            return datatables()->of($terminations_data)
                ->setRowId(function ($termination) {
                    return $termination->id;
                })
                ->addColumn('company', function ($row) {
                    return $row->college_name ?? ' ';
                })
                ->addColumn('terminated_employee', function ($row) {
                    return $row->employee_name;
                })
                ->addColumn('termination_type_name', function ($row) {
                    return $row->termination_type_name;
                })
                ->addColumn('other_consulting_officer', function ($row) {
                    return $row->designation_names ?? ' ';
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('report.termination_report', compact('colleges'));
    }

    // leaves
    public function leave(Request $request)
    {
        $logged_user = auth()->user();

        // Colleges
        if ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
        } else {
            $colleges = College::all(['id', 'name']);
        }

        // Default empty
        $leaves = collect();

        $college_id = $request->college_id ?? null;

        // Only run query when college selected
        if ($request->filled('college_id')) {

            $leaves = leave::leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
                    ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->leftjoin('colleges', 'leaves.college_id', '=', 'colleges.id')
                    ->leftjoin('departments', 'leaves.department_id', '=', 'departments.id')
                    ->leftjoin('designations', 'leaves.designation_id', '=', 'designations.id')
                    ->leftjoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
                    ->leftjoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
                    ->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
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
                    )
                    // ->where('leaves.employee_id', $employee->id)
                    ->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected', 'Cancelled')")
                    ->orderBy('id', 'DESC')
                    ->get();

                foreach ($leaves as $leave) {

                    $employeeIds = !empty($leave->reporting_designation_employee_id) ? explode(',', $leave->reporting_designation_employee_id) : [];

                    $employeeNames = \App\Models\Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                        ->whereIn('employees.id', $employeeIds)
                        ->selectRaw("CONCAT( COALESCE(name_prefixes.prefix_name, ''),' ', employees.first_name, ' ', employees.last_name) as employee_full_name")
                        ->pluck('employee_full_name')
                        ->toArray();

                    // comma separated names
                    $leave->reporting_employee_names = implode(', ', $employeeNames);
                }
        } 

        return view('report.leave_report', compact('colleges','leaves', 'college_id'));
    }

    // leave history
    public function leave_history(Request $request)
    {
        $logged_user = auth()->user();
        $isAdmin = in_array($logged_user->role_users_id, [1, 3]);

        $login_employee = DB::table('employees')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.id', $logged_user->id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name'
            )
            ->first();

        $colleges = ($logged_user->role_users_id == 3)
            ? College::whereIn('id', explode(',', $logged_user->college_id))->get()
            : College::all(['id', 'name']);

        if ($request->ajax()) {
            $query = DB::table('leaves')
                ->leftJoin('employees', 'leaves.employee_id', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'leaves.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'leaves.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'leaves.designation_id', '=', 'designations.id')
                ->leftJoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
                ->leftJoin('employees as rep_emp', 'leaves.replacement_during_leave', '=', 'rep_emp.id')
                ->leftJoin('name_prefixes as rep_prefix', 'rep_emp.prefix_id', '=', 'rep_prefix.id')
                ->select(
                    'leaves.*',
                    'name_prefixes.prefix_name',
                    'employees.first_name',
                    'employees.last_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'leave_types.leave_type as leave_type_name',
                    DB::raw("TRIM(CONCAT(COALESCE(rep_prefix.prefix_name, ''), ' ', COALESCE(rep_emp.first_name, ''), ' ', COALESCE(rep_emp.last_name, ''))) as charge_employee_name")
                );

            if (!$isAdmin) {
                $query->where('leaves.employee_id', $logged_user->id);
            } else {
                if ($request->filled('college_id') && $request->college_id != 'all') {
                    $query->where('leaves.college_id', $request->college_id);
                }
                if ($request->filled('employee_id') && $request->employee_id != 'all') {
                    $query->where('leaves.employee_id', $request->employee_id);
                }
            }

            if ($request->filled('filter_start_date')) {
                $query->whereDate('leaves.start_date', '>=', date('Y-m-d', strtotime($request->filter_start_date)));
            }
            if ($request->filled('filter_end_date')) {
                $query->whereDate('leaves.end_date', '<=', date('Y-m-d', strtotime($request->filter_end_date)));
            }
            if ($request->filled('filter_status') && $request->filter_status != 'all') {
                $query->where('leaves.status', $request->filter_status);
            }

            $query->orderBy('leaves.id', 'DESC');

            return datatables()->of($query)
                ->addColumn('employee', function ($row) {
                    return trim(($row->prefix_name ?? '') . ' ' . ($row->first_name ?? '') . ' ' . ($row->last_name ?? ''));
                })
                ->addColumn('college', fn($row) => $row->college_name ?? '')
                ->addColumn('department', fn($row) => $row->department_name ?? '')
                ->addColumn('leave_type', fn($row) => $row->leave_type_name ?? '')
                ->addColumn('charge_handover', function ($row) {
                    if (!empty($row->charge_employee_name) && trim($row->charge_employee_name) != '') {
                        return '<span class="badge" style="background: #EDE9FE; color: #5B21B6; font-weight: 600; padding: 6px 12px; border-radius: 999px; font-size: 12px; display: inline-flex; align-items: center;"><i class="fa fa-user-circle mr-1" style="color: #7C3AED;"></i> ' . e($row->charge_employee_name) . '</span>';
                    }
                    return '<span class="text-muted small">—</span>';
                })
                ->addColumn('status_badge', function ($row) {
                    if ($row->status == 'Approved') {
                        return '<span class="badge badge-success px-2 py-1"><i class="fa fa-check mr-1"></i>Approved</span>';
                    } elseif ($row->status == 'Pending') {
                        return '<span class="badge badge-warning px-2 py-1"><i class="fa fa-clock-o mr-1"></i>Pending</span>';
                    } elseif ($row->status == 'Rejected') {
                        return '<span class="badge badge-danger px-2 py-1"><i class="fa fa-times mr-1"></i>Rejected</span>';
                    } elseif ($row->status == 'Cancelled') {
                        return '<span class="badge badge-secondary px-2 py-1"><i class="fa fa-ban mr-1"></i>Cancelled</span>';
                    }
                    return '<span class="badge badge-info px-2 py-1">' . $row->status . '</span>';
                })
                ->addColumn('hod_status', function ($row) {
                    return !empty($row->hod_approval_status) ? '<span class="badge badge-info">' . $row->hod_approval_status . '</span>' : '<span class="text-muted">—</span>';
                })
                ->addColumn('reg_status', function ($row) {
                    return !empty($row->registrar_approval_status) ? '<span class="badge badge-info">' . $row->registrar_approval_status . '</span>' : '<span class="text-muted">—</span>';
                })
                ->addColumn('vc_status', function ($row) {
                    return !empty($row->vc_approval_status) ? '<span class="badge badge-info">' . $row->vc_approval_status . '</span>' : '<span class="text-muted">—</span>';
                })
                ->addColumn('action', function ($row) {
                    return '<a href="' . route('leaves.approval_status', $row->id) . '" target="_blank" class="btn btn-sm text-white" style="background: #7C3AED; border-radius: 6px;"><i class="dripicons-preview"></i> ' . __('View') . '</a>';
                })
                ->rawColumns(['status_badge', 'hod_status', 'reg_status', 'vc_status', 'action', 'charge_handover'])
                ->make(true);
        }

        return view('report.leave_history', compact('colleges', 'isAdmin', 'login_employee'));
    }

    // remaining leave Report
    public function remaining_leave_report(Request $request)
    {
        $logged_user = auth()->user();
        $isAdmin = in_array($logged_user->role_users_id, [1, 3]);

        $login_employee = DB::table('employees')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.id', $logged_user->id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name'
            )
            ->first();

        // College fetch logic
        $colleges = ($logged_user->role_users_id == 3)
            ? College::whereIn('id', explode(',', $logged_user->college_id))->get()
            : College::all(['id', 'name']);

        // Ajax handling
        if ($request->ajax()) {
            $emp_id = $request->employee_id;
            if (!$isAdmin || empty($emp_id)) {
                $emp_id = $logged_user->id;
            }

            $employee = DB::table('employees')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->where('employees.id', $emp_id)
                ->select(
                    'employees.id as employee_id',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'employees.employee_type_id',
                )
                ->first();

            $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $emp_id)->first();

            $remaining_leave_data = [];

            if ($employeeLeaveTypeDetail && $employee) {
                $leaveTypes = @unserialize($employeeLeaveTypeDetail->leave_type_detail) ?: [];

                foreach ($leaveTypes as $leave) {

                    if (($leave['employee_type_id'] ?? null) != $employee->employee_type_id) {
                        continue;
                    }
                    $alloc = (int)($leave['allocated_day'] ?? 0);
                    $rem = (int)($leave['remaining_allocated_day'] ?? 0);
                    $taken = max(0, $alloc - $rem);
                    $base = (int)($leave['base_allocated'] ?? $alloc);
                    $cf = (int)($leave['carried_forward'] ?? 0);

                    $remaining_leave_data[] = [
                        'employee_name' => ($employee->prefix_name ?? '') . ' ' . ($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''),
                        'college_name' => $employee->college_name ?? '',
                        'department_name' => $employee->department_name ?? '',
                        'leave_type_id' => $leave['leave_type_id'] ?? null,
                        'leave_type' => $leave['leave_type'] ?? '',
                        'base_allocated' => $base,
                        'carried_forward' => $cf,
                        'allocated_day' => $alloc,
                        'taken_day' => $taken,
                        'remaining_allocated_day' => $rem,
                    ];
                }
            }

            return datatables()->of($remaining_leave_data)
                ->addColumn('id', fn($row) => $row['leave_type_id'])
                ->addColumn('college', fn($row) => $row['college_name'])
                ->addColumn('department', fn($row) => $row['department_name'])
                ->addColumn('employee', fn($row) => $row['employee_name'])
                ->addColumn('leave_type', fn($row) => $row['leave_type'])
                ->addColumn('base_allocated', fn($row) => $row['base_allocated'])
                ->addColumn('carried_forward', fn($row) => $row['carried_forward'])
                ->addColumn('allocated_day', fn($row) => $row['allocated_day'])
                ->addColumn('taken_day', fn($row) => $row['taken_day'])
                ->addColumn('remaining_allocated_day', fn($row) => $row['remaining_allocated_day'])
                ->rawColumns(['employee', 'college', 'department', 'leave_type', 'base_allocated', 'carried_forward', 'allocated_day', 'taken_day', 'remaining_allocated_day'])
                ->make(true);
        }

        return view('report.remaining_leave_report', compact('colleges', 'isAdmin', 'login_employee'));
    }

    // remaining leave history  Report
    public function remaining_leave_history_report(Request $request)
    {
        $logged_user = auth()->user();
        $isAdmin = in_array($logged_user->role_users_id, [1, 3]);

        $login_employee = DB::table('employees')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.id', $logged_user->id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name'
            )
            ->first();

        // College fetch logic
        $colleges = ($logged_user->role_users_id == 3)
            ? College::whereIn('id', explode(',', $logged_user->college_id))->get()
            : College::all(['id', 'name']);

        // Ajax handling
        if ($request->ajax()) {
            $emp_id = $request->employee_id;
            if (!$isAdmin || empty($emp_id)) {
                $emp_id = $logged_user->id;
            }

            $employee = DB::table('employees')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->where('employees.id', $emp_id)
                ->select(
                    'employees.id as employee_id',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'employees.employee_type_id',
                )
                ->first();

            $histQuery = EmployeeLeaveHistory::where('employee_id', $emp_id);
            if ($request->filled('year')) {
                $histQuery->where('year', $request->year);
            }
            $employeeLeaveHistories = $histQuery->orderBy('year', 'DESC')->get();

            $remaining_leave_data = [];

            if ($employee) {
                foreach ($employeeLeaveHistories as $employeeLeaveTypeDetail) {
                    $leaveTypes = @unserialize($employeeLeaveTypeDetail->leave_type_detail) ?: [];

                    foreach ($leaveTypes as $leave) {
                        if (($leave['employee_type_id'] ?? null) != $employee->employee_type_id) {
                            continue;
                        }

                        $remaining_leave_data[] = [
                            'year' => $employeeLeaveTypeDetail->year,
                            'employee_name' => ($employee->prefix_name ?? '') . ' ' . ($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''),
                            'college_name' => $employee->college_name ?? '',
                            'department_name' => $employee->department_name ?? '',
                            'leave_type_id' => $leave['leave_type_id'] ?? null,
                            'leave_type' => $leave['leave_type'] ?? '',
                            'allocated_day' => (int)($leave['allocated_day'] ?? 0),
                            'remaining_allocated_day' => (int)($leave['remaining_allocated_day'] ?? 0),
                        ];
                    }
                }
            }

            return datatables()->of($remaining_leave_data)
                ->addColumn('year', fn($row) => $row['year'])
                ->addColumn('id', fn($row) => $row['leave_type_id'])
                ->addColumn('college', fn($row) => $row['college_name'])
                ->addColumn('department', fn($row) => $row['department_name'])
                ->addColumn('employee', fn($row) => $row['employee_name'])
                ->addColumn('leave_type', fn($row) => $row['leave_type'])
                ->addColumn('allocated_day', fn($row) => $row['allocated_day'])
                ->addColumn('remaining_allocated_day', fn($row) => $row['remaining_allocated_day'])
                ->rawColumns(['employee', 'college', 'department', 'leave_type', 'allocated_day', 'remaining_allocated_day', 'year'])
                ->make(true);
        }

        return view('report.remaining_leave_history_report', compact('colleges', 'isAdmin', 'login_employee'));
    }

    // category wise report
    public function category(Request $request)
    {

        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all('id', 'name');
        }
        $categories = Category::all('id', 'name');

        // dd($request->category_id);
        if (request()->ajax()) {
            if (!empty($request->college_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.category_file',
                        'category.name as category_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                        ->where('employees.college_id', $request->college_id)
                        ->where('employee_certificate_attests.category_id', $request->category_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.category_file',
                        'category.name as category_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                        ->where('employee_certificate_attests.category_id', $request->category_id)
                        ->where('employees.college_id', $request->college_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } elseif (!empty($request->category_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.category_file',
                        'category.name as category_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                        ->where('employee_certificate_attests.category_id', $request->category_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.category_file',
                        'category.name as category_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                        ->where('employee_certificate_attests.category_id', $request->category_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } else {


                $employees = collect();
            }


            return datatables()->of($employees)
                ->setRowId(function ($employee) {
                    return $employee->id;
                })
                ->addColumn('username', function ($row) {
                    return $username = $row->username ?? '---';
                })
                ->addColumn('name', function ($row) {
                    return $row->full_name ?? '';
                })
                ->addColumn('college', function ($row) {
                    return $row->college_name ?? '';
                })
                ->addColumn('department', function ($row) {
                    return $row->department_name ?? '';
                })
                ->addColumn('designation', function ($row) {
                    return $row->designation_name ?? '';
                })
                ->addColumn('category_name', function ($row) {
                    return $row->category_name ?? '';
                })
                ->addColumn('category_file', function ($row) {
                    return $row->category_file ?? '';
                })
                ->make(true);
        }

        return view('report.category_wise_report', compact('colleges', 'categories'));
    }

    // sub category wise report
    public function sub_category(Request $request)
    {

        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all('id', 'name');
        }
        $sub_categories = subCategory::all('id', 'name');

        // dd($request->category_id);
        if (request()->ajax()) {
            if (!empty($request->college_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.sub_category_file',
                        'subcategory.name as subcategory_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                        ->where('employees.college_id', $request->college_id)
                        ->where('employee_certificate_attests.sub_category_id', $request->sub_category_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.sub_category_file',
                        'subcategory.name as subcategory_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                        ->where('employee_certificate_attests.sub_category_id', $request->sub_category_id)
                        ->where('employees.college_id', $request->college_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } elseif (!empty($request->sub_category_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.sub_category_file',
                        'subcategory.name as subcategory_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                        ->where('employee_certificate_attests.sub_category_id', $request->sub_category_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',
                        'employee_certificate_attests.sub_category_file',
                        'subcategory.name as subcategory_name'
                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                        ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                        ->where('employee_certificate_attests.sub_category_id', $request->sub_category_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } else {
                // if (auth()->user()->role_users_id == 3) {
                //     $employees = Employee::select(
                //         'employees.*',
                //         'colleges.name as college_name',
                //         'users.username as username',
                //         'departments.department_name',
                //         'designations.designation_name',
                //         'employee_certificate_attests.sub_category_file',
                //         'subcategory.name as subcategory_name'
                //     )
                //         ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                //         ->leftJoin('users', 'employees.id', '=', 'users.id')
                //         ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                //         ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                //         ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                //         ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                //         ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                //         ->where('employees.is_active', 1)
                //         ->get();
                // } else {
                //     $employees = Employee::select(
                //         'employees.*',
                //         'colleges.name as college_name',
                //         'users.username as username',
                //         'departments.department_name',
                //         'designations.designation_name',
                //         'employee_certificate_attests.sub_category_file',
                //         'subcategory.name as subcategory_name'
                //     )
                //         ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                //         ->leftJoin('users', 'employees.id', '=', 'users.id')
                //         ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                //         ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                //         ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                //         ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')
                //         ->where('employees.is_active', 1)
                //         ->get();
                // }

                $employees = collect();
            }


            return datatables()->of($employees)
                ->setRowId(function ($employee) {
                    return $employee->id;
                })
                ->addColumn('username', function ($row) {
                    return $username = $row->username ?? '---';
                })
                ->addColumn('name', function ($row) {
                    return $row->full_name ?? '';
                })
                ->addColumn('college', function ($row) {
                    return $row->college_name ?? '';
                })
                ->addColumn('department', function ($row) {
                    return $row->department_name ?? '';
                })
                ->addColumn('designation', function ($row) {
                    return $row->designation_name ?? '';
                })
                ->addColumn('subcategory_name', function ($row) {
                    return $row->subcategory_name ?? '';
                })
                ->addColumn('sub_category_file', function ($row) {
                    return $row->sub_category_file ?? '';
                })
                ->make(true);
        }

        return view('report.sub_category_wise_report', compact('colleges', 'sub_categories'));
    }

    // gender_wise report
    public function gender_wise(Request $request)
    {

        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $colleges = College::all('id', 'name');
        }


        // dd($request->category_id);
        if (request()->ajax()) {
            if (!empty($request->college_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',

                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')

                        ->where('employees.college_id', $request->college_id)
                        ->where('employees.gender', $request->gender_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',

                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')

                        ->where('employees.college_id', $request->college_id)
                        ->where('employees.gender', $request->gender_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } elseif (!empty($request->gender_id)) {
                if (auth()->user()->role_users_id == 3) {

                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',

                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')

                        ->where('employees.gender', $request->gender_id)
                        ->whereIn('employees.college_id', explode(',', auth()->user()->college_id))
                        ->where('employees.is_active', 1)
                        ->get();
                } else {
                    $employees = Employee::select(
                        'employees.*',
                        'colleges.name as college_name',
                        'users.username as username',
                        'departments.department_name',
                        'designations.designation_name',

                    )
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')

                        ->where('employees.gender', $request->gender_id)
                        ->where('employees.is_active', 1)
                        ->get();
                }
            } else {


                $employees = collect();
            }


            return datatables()->of($employees)
                ->setRowId(function ($employee) {
                    return $employee->id;
                })
                ->addColumn('username', function ($row) {
                    return $username = $row->username ?? '---';
                })
                ->addColumn('name', function ($row) {
                    return $row->full_name ?? '';
                })
                ->addColumn('college', function ($row) {
                    return $row->college_name ?? '';
                })
                ->addColumn('department', function ($row) {
                    return $row->department_name ?? '';
                })
                ->addColumn('designation', function ($row) {
                    return $row->designation_name ?? '';
                })
                ->addColumn('gender', function ($row) {
                    return $row->gender ?? '';
                })

                ->make(true);
        }

        return view('report.gender_wise_report', compact('colleges'));
    }




    public function account(Request $request)
    {

        $logged_user = auth()->user();
        $accounts = FinanceBankCash::all('id', 'account_name');
        $start_date = Carbon::parse($request->filter_start_date)->format('Y-m-d') ?? '';
        $end_date = Carbon::parse($request->filter_end_date)->format('Y-m-d') ?? '';


        if ($logged_user->can('report-account')) {
            if (request()->ajax()) {
                if (!empty($request->account_id)) {
                    $transactions = FinanceTransaction::where('account_id', $request->account_id)
                        ->where(function ($query) use ($start_date, $end_date) {
                            $query->whereBetween('deposit_date', [$start_date, $end_date])
                                ->OrWhereBetween('expense_date', [$start_date, $end_date]);
                        })
                        ->get();
                } else {
                    $transactions = [];
                }

                return datatables()->of($transactions)
                    ->setRowId(function ($transaction) {
                        return $transaction->id;
                    })
                    ->addColumn('transaction_date', function ($row) {
                        return empty($row->expense_reference) ? $row->deposit_date : $row->expense_date;
                    })
                    ->addColumn('type', function ($row) {
                        if ($row->category == 'transfer') {
                            return trans('file.Transfer');
                        } else {
                            return $row->expense_reference ? trans('file.Expense') : trans('file.Income');
                        }
                    })
                    ->addColumn('reference_no', function ($row) {
                        return empty($row->expense_reference) ? $row->deposit_reference : $row->expense_reference;
                    })
                    ->addColumn('credit', function ($row) {
                        if ($row->deposit_reference) {
                            return $row->amount;
                        } else {
                            return '0.00';
                        }
                    })
                    ->addColumn('debit', function ($row) {
                        if ($row->expense_reference) {
                            return $row->amount;
                        } else {
                            return '0.00';
                        }
                    })
                    ->make(true);
            }

            return view('report.account_report', compact('accounts'));
        }

        return abort('403', __('You are not authorized'));
    }

    public function expense(Request $request)
    {
        $logged_user = auth()->user();

        $categories = ExpenseType::select('id', 'type')->get();

        $start_date = empty($request->filter_start_date) ? '' : Carbon::parse($request->filter_start_date)->format('Y-m-d');
        $end_date = empty($request->filter_end_date) ? '' : Carbon::parse($request->filter_end_date)->format('Y-m-d');



        if ($request->category_id) {
            $expenses = FinanceExpense::with('Account:id,account_name', 'Payee:id,payee_name', 'Category:id,type')
                ->where('category_id', $request->category_id)
                ->whereBetween('expense_date', [$start_date, $end_date])
                ->get();
        } else {
            $expenses = FinanceExpense::with('Account:id,account_name', 'Payee:id,payee_name', 'Category:id,type')
                ->whereBetween('expense_date', [$start_date, $end_date])
                ->get();
        }

        if ($logged_user->can('report-expense')) {
            if (request()->ajax()) {
                return datatables()->of($expenses)
                    ->setRowId(function ($expense) {
                        return $expense->id;
                    })
                    ->addColumn('account', function ($row) {
                        return empty($row->Account->account_name) ? '' : $row->Account->account_name;
                    })
                    ->addColumn('payee', function ($row) {
                        return empty($row->Payee->payee_name) ? '' : $row->Payee->payee_name;
                    })
                    ->addColumn('category', function ($row) {
                        return empty($row->Category->type) ? '' : $row->Category->type;
                    })
                    ->make(true);
            }

            return view('report.expense_report', compact('categories'));
        }

        return abort('403', __('You are not authorized'));
    }

    public function deposit(Request $request)
    {
        $logged_user = auth()->user();

        $start_date = empty($request->filter_start_date) ? '' : Carbon::parse($request->filter_start_date)->format('Y-m-d');
        $end_date = empty($request->filter_end_date) ? '' : Carbon::parse($request->filter_end_date)->format('Y-m-d');

        if ($request->category) {
            $deposits = FinanceDeposit::with('Account:id,account_name', 'Payer:id,payer_name')
                ->where('category', $request->category)
                ->whereBetween('deposit_date', [$start_date, $end_date])
                ->get();
        } else {
            $deposits = FinanceDeposit::with('Account:id,account_name', 'Payer:id,payer_name')
                ->whereBetween('deposit_date', [$start_date, $end_date])
                ->get();
        }

        if ($logged_user->can('report-deposit')) {
            if (request()->ajax()) {
                return datatables()->of($deposits)
                    ->setRowId(function ($deposit) {
                        return $deposit->id;
                    })
                    ->addColumn('account', function ($row) {
                        return empty($row->Account->account_name) ? '' : $row->Account->account_name;
                    })
                    ->addColumn('payer', function ($row) {
                        return empty($row->Payer->payer_name) ? '' : $row->Payer->payer_name;
                    })
                    ->addColumn('category', function ($row) {
                        return empty($row->category) ? '' : $row->category;
                    })
                    ->make(true);
            }

            return view('report.deposit_report');
        }

        return abort('403', __('You are not authorized'));
    }

    public function transaction(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('report-transaction')) {
            if (request()->ajax()) {
                $start_date = empty($request->filter_start_date) ? '' : Carbon::parse($request->filter_start_date)->format('Y-m-d');
                $end_date = empty($request->filter_end_date) ? '' : Carbon::parse($request->filter_end_date)->format('Y-m-d');

                $transactions = FinanceTransaction::with('Account:id,account_name')
                    ->whereBetween('deposit_date', [$start_date, $end_date])
                    ->orWhereBetween('expense_date', [$start_date, $end_date])
                    ->get();
                return datatables()->of($transactions)
                    ->setRowId(function ($transaction) {
                        return $transaction->id;
                    })
                    ->addColumn('account', function ($row) {
                        $button = '<h6><a href="' . route('transactions.show', $row->Account->id) . '">' . $row->Account->account_name . '</a></h6>';

                        return $button;
                    })
                    ->addColumn('date', function ($row) {
                        return empty($row->expense_reference) ? $row->deposit_date : $row->expense_date;
                    })
                    ->addColumn('ref_no', function ($row) {
                        return empty($row->expense_reference) ? $row->deposit_reference : $row->expense_reference;
                    })
                    ->rawColumns(['account'])
                    ->make(true);
            }
            return view('report.transaction_report');
        }
        return abort('403', __('You are not authorized'));
    }

    public function pension(Request $request)
    {
        $logged_user = auth()->user();
        $colleges = College::all();
        $selected_date = empty($request->filter_month_year)
            ? now()->format('F Y')
            : str_replace('-', ' ', $request->filter_month_year);

        if (request()->ajax()) {

            if (!empty($request->filter_employee)) {
                $payslips = Payslip::with(['employee:id,first_name,last_name'])
                    ->where('employee_id', $request->filter_employee)
                    ->where('month_year', $selected_date)
                    ->where('gpf', '!=', 0)
                    ->where('gpf', '!=', NULL)
                    ->where('payslips.is_closed', 1)
                    ->get();
            } elseif (!empty($request->filter_company)) {
                $payslips = Payslip::with(['employee:id,first_name,last_name'])
                    ->where('college_id', $request->filter_company)
                    ->where('month_year', $selected_date)
                    ->where('gpf', '!=', 0)
                    ->where('gpf', '!=', NULL)
                    ->where('payslips.is_closed', 1)
                    ->get();
            } else {
                $payslips = Payslip::with(['employee:id,first_name,last_name'])
                    ->where('month_year', $selected_date)
                    ->where('gpf', '!=', 0)
                    ->where('gpf', '!=', NULL)
                    ->where('payslips.is_closed', 1)
                    ->latest('created_at')
                    ->get();
            }

            // Calculate grand totals
            $grandTotalBasic = $payslips->sum('basic_salary');
            $grandTotalPension = 0;
            $grandTotalRemaining = 0;

            foreach ($payslips as $payslip) {
                if ($payslip->pension_type == 'percentage') {
                    $pensionAmount = ($payslip->basic_salary * $payslip->pension_amount) / 100;
                    $remaining = $payslip->basic_salary - $pensionAmount;
                } else {
                    $pensionAmount = $payslip->pension_amount;
                    $remaining = $payslip->basic_salary - $pensionAmount;
                }
                $grandTotalPension += $pensionAmount;
                $grandTotalRemaining += $remaining;
            }

            return datatables()->of($payslips)
                ->setRowId(function ($payslip) {
                    return $payslip->id;
                })
                ->addColumn('employee_name', function ($row) {
                    return $row->employee->full_name;
                })
                ->addColumn('basic_salary', function ($row) {
                    return $row->basic_salary;
                })
                ->addColumn('pension_amount', function ($row) {
                    return $row->pension_amount;
                })
                ->addColumn('pension_type', function ($row) {
                    return $row->pension_type;
                })
                ->addColumn('remaining', function ($row) {
                    if ($row->pension_type == 'percentage') {
                        return $row->basic_salary - (($row->basic_salary * $row->pension_amount) / 100);
                    } else {
                        return $row->basic_salary - $row->pension_amount;
                    }
                })
                ->with([
                    'grand_totals' => [
                        'basic_salary' => $grandTotalBasic,
                        'pension_amount' => $grandTotalPension,
                        'remaining' => $grandTotalRemaining
                    ]
                ])
                ->make(true);
        }

        return view('report.pension_report', compact('colleges'));
    }

    public function payslip_report(Request $request)
    {
        // dd($request->all());
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 3) {

            $companies = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {
            $companies = College::all();
        }

        $selected_date = $this->parseMonthYearFilter($request->filter_month_year);
        $selected_date_to = $this->parseMonthYearFilter($request->filter_month_year_to);

        if (empty($selected_date) && !empty($selected_date_to)) {
            $selected_date = $selected_date_to;
        } elseif (!empty($selected_date) && empty($selected_date_to)) {
            $selected_date_to = $selected_date;
        } elseif (empty($selected_date) && empty($selected_date_to)) {
            $selected_date = now()->format('F Y');
            $selected_date_to = now()->format('F Y');
        }


        // dd($selected_date,$selected_date_to);
        if (request()->ajax()) {
            if (!empty($request->filter_employee)) {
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
                    ->where('payslips.employee_id', $request->filter_employee)
                    ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') >= STR_TO_DATE(?, '%M %Y')", [$selected_date])
                    ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') <= STR_TO_DATE(?, '%M %Y')", [$selected_date_to])
                    ->where('payslips.is_closed', 1)
                    ->get();
            } elseif (!empty($request->filter_company)) {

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
                    ->where('employees.college_id', $request->filter_company)
                    ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') >= STR_TO_DATE(?, '%M %Y')", [$selected_date])
                    ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') <= STR_TO_DATE(?, '%M %Y')", [$selected_date_to])
                    ->where('payslips.is_closed', 1)
                    ->get();
            } else {
                // dd($selected_date);


                if ($request->filter_company == 0 && $request->filter_employee == 0) {
                    if (auth()->user()->role_users_id != 1) {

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
                            ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') >= STR_TO_DATE(?, '%M %Y')", [$selected_date])
                            ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') <= STR_TO_DATE(?, '%M %Y')", [$selected_date_to])
                            ->where('payslips.is_closed', 1)
                            ->where('payslips.employee_id', auth()->user()->id)
                            ->get();
                    } else {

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
                            ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') >= STR_TO_DATE(?, '%M %Y')", [$selected_date])
                            ->whereRaw("STR_TO_DATE(payslips.month_year, '%M %Y') <= STR_TO_DATE(?, '%M %Y')", [$selected_date_to])
                            ->where('payslips.is_closed', 1)
                            ->get();

                        // dd($payslips);
                    }
                } else {
                    return response()->json(['data' => []]);
                }
            }

            return datatables()->of($payslips)
                ->setRowId(function ($payslip) {
                    return $payslip->id;
                })
                ->addColumn('payslip_number', function ($payslip) {
                    return $payslip->payslip_number;
                })
                ->addColumn('bank_account', function ($payslip) {
                    $account = $payslip->account_number ?? '';
                    $bank = $payslip->bank_name ?? '';
                    $code = $payslip->bank_code ?? '';

                    $result = $account;

                    if ($bank !== '') {
                        $result .= $account ? ' - ' . $bank : $bank;
                    }

                    if ($code !== '') {
                        $result .= ' (' . $code . ')';
                    }

                    return $result;
                })
                ->addColumn('employee_name', function ($payslip) {
                    $prefix = $payslip->prefix_name ?? '';
                    $first = $payslip->first_name ?? '';
                    $last = $payslip->last_name ?? '';
                    $designation = $payslip->designation_name ?? '';

                    $name = trim($prefix . ' ' . $first . ' ' . $last);

                    if ($designation !== '') {
                        $name .= ' (' . $designation . ')';
                    }

                    return $name;
                })

                ->addColumn('salary_details', function ($payslip) {
                    $basic = number_format($payslip->basic_salary);
                    $gross = number_format($payslip->gross_value);
                    $net = number_format($payslip->net_salary);
                    $deductions = number_format($payslip->deductions_amount);
                    $da = 0;

                    if (!empty($payslip->allowances)) {
                        $allowances = json_decode($payslip->allowances, true);
                        foreach ($allowances as $allowance) {
                            if (isset($allowance['allowance_title']) && strtolower($allowance['allowance_title']) === 'da') {
                                $da = number_format($allowance['calculated_amount']);
                            }
                        }
                    }

                    return "Basic: ₹$basic<br>DA: ₹$da<br>Gross: ₹$gross<br>Deductions: ₹$deductions<br>Net: ₹$net";
                })
                ->addColumn('month_year', function ($payslip) {
                    return $payslip->month_year;
                })
                ->addColumn('created_at', function ($payslip) {
                    return \Carbon\Carbon::parse($payslip->created_at)->format('d-m-Y');
                })
                ->addColumn('action', function ($data) {
                    $button = '<a id="' . $data->id . '" class="show btn btn-primary btn-sm" href="' . route('payslip_details.show', $data->id) . '" target="_blank"><i class="dripicons-preview"></i></a>';

                    $button .= '&nbsp;&nbsp;';
                    // $button .= '<a id="' . $data->id . '" class="download btn btn-info btn-sm" href="' . route('payslip.pdf', $data->id) . '"><i class="dripicons-download"></i></a>';
                    return $button;
                })
                ->rawColumns(['salary_details', 'action']) // allow HTML rendering
                ->make(true);
        }

        return view('report.payslip_report_new', compact('companies'));
    }





    // employee wise report
    public function employee_wise_report(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
        } else {
            $colleges = College::all('id', 'name');
        }

        $employeeTypes = DB::table('employee_types')->select('id', 'name')->get();

        if ($request->ajax()) {

            // ❗ IMPORTANT: Agar search nahi hua
            if (
                empty($request->college_id) ||
                empty($request->employee_type_id) ||
                empty($request->status_id) ||
                empty($request->month_year) ||
                empty($request->to_month_year)
            ) {
                return datatables()->of(collect())->make(true); // ✅ empty data
            }

            // ✅ Date Range
            $first_date = date('Y-m-01', strtotime($request->month_year));
            $last_date  = date('Y-m-t', strtotime($request->to_month_year));

            $employees = Employee::select(
                'employees.*',
                'colleges.name as college_name',
                'users.username as username',
                'departments.department_name',
                'designations.designation_name'
            )
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('users', 'employees.id', '=', 'users.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id');

            // Filters
            $employees->where('employees.college_id', $request->college_id)
                ->where('employees.employee_type_id', $request->employee_type_id)
                ->where('employees.status_id', $request->status_id)
                ->where('employees.is_active', 1);

            // Role restriction
            if ($logged_user->role_users_id == 3) {
                $employees->whereIn('employees.college_id', explode(',', $logged_user->college_id));
            }

            return datatables()->of($employees)

                ->setRowId(fn($employee) => $employee->id)

                ->addColumn('username', fn($row) => $row->username ?? '---')
                ->addColumn('name', fn($row) => $row->full_name ?? '')
                ->addColumn('college', fn($row) => $row->college_name ?? '')
                ->addColumn('department', fn($row) => $row->department_name ?? '')
                ->addColumn('designation', fn($row) => $row->designation_name ?? '')
                ->addColumn('gender', fn($row) => $row->gender ?? '')

                ->addColumn('total_working_days', function ($row) use ($first_date, $last_date) {
                    return DB::table('attendances')
                        ->where('employee_id', $row->id)
                        ->whereIn('attendance_status', ['P', 'WO-I', 'WO-II', 'WO-III', 'WO-IV', 'WO-V'])
                        ->whereBetween('attendance_date', [$first_date, $last_date])
                        ->count();
                })

                ->addColumn('total_leaves', function ($row) use ($first_date, $last_date) {

                    return DB::table('leaves')
                        ->where('employee_id', $row->id)
                        ->where('status', 'Approved') // ✅ important
                        ->whereBetween('start_date', [$first_date, $last_date])
                        ->sum('total_days'); // ✅ count nahi, sum
                })

                ->make(true);
        }

        return view('report.employee_wise_report', compact('colleges', 'employeeTypes'));
    }

    public function employee_details_report(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
            $designations = designation::all('id', 'designation_name');
        } else {
            $colleges = College::all('id', 'name');
            $designations = designation::all('id', 'designation_name');
        }

        if ($request->ajax()) {
            // ---- One row per employee ke liye "latest record" sub-queries ----
            // salary_basics / employee_bank_accounts / employee_certificate_attests
            // me ek employee ki ek se zyada rows ho sakti hain. Seedha leftJoin
            // karne par rows fan out ho jati hain aur screen par bhi duplicate
            // employees dikhte hain. Isliye MAX(id) wala latest record lete hain.
            $latestOf = function ($table, $alias, $columns) {
                return DB::table($table, $alias)
                    ->joinSub(
                        DB::table($table)
                            ->select('employee_id', DB::raw('MAX(id) as latest_id'))
                            ->groupBy('employee_id'),
                        'l', 'l.employee_id', '=', $alias . '.employee_id'
                    )
                    ->whereColumn($alias . '.id', 'l.latest_id')
                    ->select($columns);
            };

            $latestCertificate = $latestOf(
                'employee_certificate_attests',
                'eca',
                ['eca.employee_id', 'eca.category_id', 'eca.sub_category_id']
            );

            $latestBankAccount = $latestOf(
                'employee_bank_accounts',
                'eba',
                [
                    'eba.employee_id',
                    'eba.bank_name',
                    'eba.account_number',
                    'eba.bank_code',
                    'eba.branch_address',
                    'eba.branch_city',
                    'eba.branch_state',
                    'eba.branch_country',
                ]
            );

            $latestSalary = $latestOf(
                'salary_basics',
                'sb',
                ['sb.employee_id', 'sb.basic_salary', 'sb.grade_pay_id']
            );

            $employees = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
                ->leftJoin('users', 'employees.id', '=', 'users.id')
                ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
                ->leftJoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
                ->leftJoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
                ->leftJoinSub($latestBankAccount, 'eba', 'employees.id', '=', 'eba.employee_id')
                ->leftJoinSub($latestSalary, 'sb', 'employees.id', '=', 'sb.employee_id')
                ->leftJoin('gradepays', 'sb.grade_pay_id', '=', 'gradepays.id')
                ->leftJoinSub($latestCertificate, 'eca', 'employees.id', '=', 'eca.employee_id')
                ->leftJoin('category', 'eca.category_id', '=', 'category.id')
                ->leftJoin('subcategory', 'eca.sub_category_id', '=', 'subcategory.id')
                ->select(
                    'employees.id',
                    'employees.first_name',
                    'employees.last_name',
                    'employees.full_name_hi',
                    'employees.contact_no',
                    'employees.adhar_number',
                    'employees.pan_number',
                    'employees.email',
                    'employees.staff_id',
                    'employees.gender',
                    'employees.group_name',
                    'employees.date_of_birth',
                    'employees.exit_date',
                    'employees.joining_date',
                    'employees.epic_no',
                    'employees.address as emp_address',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'statuses.status_title as nature_of_employment',
                    'users.username',
                    'users.profile_photo',
                    'employee_types.name as employee_type_name',
                    'disciplines.discipline_name',
                    'eba.bank_name',
                    'eba.account_number',
                    'eba.bank_code as ifsc_code',
                    'eba.branch_address',
                    'eba.branch_city',
                    'eba.branch_state',
                    'eba.branch_country',
                    'category.name as category_name',
                    'subcategory.name as sub_category_name',
                    'employee_address.pres_address',
                    'employee_address.pres_city',
                    'employee_address.pres_state',
                    'sb.basic_salary',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_name'
                )
                ->where('employees.is_active', 1);

            if ($logged_user->role_users_id == 3) {
                $employees->whereIn('employees.college_id', explode(',', $logged_user->college_id));
            }

            if (!empty($request->college_id) && $request->college_id != 0) {
                $employees->where('employees.college_id', $request->college_id);
            }

            if (!empty($request->department_id) && $request->department_id != 0) {
                $employees->where('employees.department_id', $request->department_id);
            }

            if (!empty($request->designation_id) && $request->designation_id != 0) {
                $employees->where('employees.designation_id', $request->designation_id);
            }

            // ---- Global search bar ----
            // serverSide table hai, isliye DataTables ka search box sirf 'search[value]' bhejta hai.
            // Bina is block ke search box dikhta to hai par kuch filter nahi karta.
            $search = trim((string) $request->input('search.value', ''));

            if ($search !== '') {
                $employees->where(function ($query) use ($search) {
                    $like = '%' . $search . '%';

                    foreach ([
                        'employees.first_name',
                        'employees.last_name',
                        'employees.full_name_hi',
                        'employees.contact_no',
                        'employees.adhar_number',
                        'employees.pan_number',
                        'employees.epic_no',
                        'employees.email',
                        'employees.staff_id',
                        'employees.group_name',
                        'employees.gender',
                        'employees.address',
                        'name_prefixes.prefix_name',
                        'colleges.name',
                        'departments.department_name',
                        'designations.designation_name',
                        'statuses.status_title',
                        'users.username',
                        'employee_types.name',
                        'disciplines.discipline_name',
                        'eba.bank_name',
                        'eba.account_number',
                        'eba.bank_code',
                        'eba.branch_address',
                        'eba.branch_city',
                        'eba.branch_state',
                        'employee_address.pres_address',
                        'employee_address.pres_city',
                        'employee_address.pres_state',
                        'category.name',
                        'subcategory.name',
                        'sb.basic_salary',
                        'gradepays.grade_pay_level',
                        'gradepays.grade_pay_name',
                    ] as $column) {
                        $query->orWhere($column, 'like', $like);
                    }
                });
            }

            // NULL aur khali STRING ('') dono ko '---' me convert karta hai
            $dash = function ($v) {
                return ($v === null || trim((string) $v) === '') ? '---' : $v;
            };

            $cleanDate = function ($v) {
                if (empty($v) || str_contains((string) $v, '-0001') || $v == '0000-00-00') {
                    return '---';
                }
                $parsed = \App\Services\CelebrationService::parseFlexibleDate($v);
                return $parsed ? $parsed->format('d/m/Y') : '---';
            };

            // ---- Column order EXACTLY report header / Excel export se match karta hai ----
            return datatables()->of($employees)
                ->setRowId(fn($row) => $row->id)
                ->addColumn('photo', function ($row) {
                    $photo = !empty($row->profile_photo) ? asset('uploads/profile_photos/' . $row->profile_photo) : asset('uploads/profile_photos/avatar.jpg');
                    return '<img src="' . $photo . '" class="rounded-circle" width="40" height="40" style="object-fit:cover;">';
                })
                ->addColumn('full_name', function ($row) use ($dash) {
                    return $dash(trim(($row->prefix_name ? $row->prefix_name . ' ' : '') . $row->first_name . ' ' . $row->last_name));
                })
                ->addColumn('full_name_hi', fn($row) => $dash($row->full_name_hi))
                ->addColumn('college', fn($row) => $dash($row->college_name))
                ->addColumn('department', fn($row) => $dash($row->department_name))
                ->addColumn('discipline', fn($row) => $dash($row->discipline_name))
                ->addColumn('designation', fn($row) => $dash($row->designation_name))
                ->addColumn('employee_category', fn($row) => $dash($row->employee_type_name))
                ->addColumn('nature_of_employment', fn($row) => $dash($row->nature_of_employment))
                ->addColumn('uid', fn($row) => $dash($row->staff_id ?: $row->username))
                ->addColumn('email', fn($row) => $dash($row->email))
                ->addColumn('mobile_no', fn($row) => $dash($row->contact_no))
                ->addColumn('gender', fn($row) => $dash($row->gender))
                ->addColumn('date_of_birth', fn($row) => $cleanDate($row->date_of_birth))
                ->addColumn('joining_date', fn($row) => $cleanDate($row->joining_date))
                ->addColumn('exit_date', fn($row) => $cleanDate($row->exit_date))
                ->addColumn('adhar_number', fn($row) => $dash($row->adhar_number))
                ->addColumn('pan_number', fn($row) => $dash($row->pan_number))
                ->addColumn('epic_no', fn($row) => $dash($row->epic_no))
                ->addColumn('group_name', fn($row) => $dash($row->group_name))
                ->addColumn('basic_salary', fn($row) => !empty($row->basic_salary) ? number_format($row->basic_salary, 2) : '0.00')
                ->addColumn('level', fn($row) => $dash($row->grade_pay_level ?: $row->grade_pay_name))
                ->addColumn('bank_name', fn($row) => $dash($row->bank_name))
                ->addColumn('branch_address', function ($row) use ($dash) {
                    $parts = array_filter([
                        $row->branch_address ?? null,
                        $row->branch_city ?? null,
                        $row->branch_state ?? null,
                        $row->branch_country ?? null,
                    ], function ($v) {
                        return $v !== null && trim((string) $v) !== '';
                    });
                    return $dash(!empty($parts) ? implode(', ', $parts) : null);
                })
                ->addColumn('account_number', fn($row) => $dash($row->account_number))
                ->addColumn('ifsc_code', fn($row) => $dash($row->ifsc_code))
                ->addColumn('category', fn($row) => $dash($row->category_name))
                ->addColumn('sub_category', fn($row) => $dash($row->sub_category_name))
                ->rawColumns(['photo'])
                ->make(true);
        }

        return view('report.employee_details_report', compact('colleges', 'designations'));
    }

    /**
     * Employee Detail Report — Excel (.xlsx) export
     *
     * Ye server-side chalta hai, isliye bade report me bhi jaldi hota hai.
     * DataTables ka client-side 'excelHtml5' poori table ko DOM me build karke
     * JSZip se zip karta tha, jo 26 columns par bahut slow ho jata tha.
     *
     * Yahan hum:
     *   - wahi filters + search apply karte hain jo screen par lagaye hain,
     *   - result ko chunk me padhte hain (memory safe),
     *   - seedha .xlsx file stream karte hain.
     */
    public function employee_details_export(Request $request)
    {
        $logged_user = auth()->user();

        // ---- One row per employee ke liye "latest record" sub-queries ----
        //
        // Ye teenon tables HISTORICAL hain, ek employee ki inme se ek se zyada
        // rows ho sakti hain:
        //   salary_basics          -> har payslip revision ki alag row
        //   employee_bank_accounts -> ek employee ke kai bank accounts
        //   employee_certificate_attests -> multiple attestation uploads
        //
        // Inhe seedha leftJoin karne par rows FAN OUT ho jati hain
        // (481 rows ban rahe the 471 employees ke liye). Isliye har table se
        // sirf latest (MAX(id)) record lete hain — export me har employee
        // exactly ek baar aayega.
        $latestOf = function ($table, $alias, $columns) {
            return DB::table($table, $alias)
                ->joinSub(
                    DB::table($table)
                        ->select('employee_id', DB::raw('MAX(id) as latest_id'))
                        ->groupBy('employee_id'),
                    'l', 'l.employee_id', '=', $alias . '.employee_id'
                )
                ->whereColumn($alias . '.id', 'l.latest_id')
                ->select($columns);
        };

        // 'Category' aur 'Sub Category' employee ke CERTIFICATION & ATTESTATION
        // record se aate hain (employee_certificate_attests -> category / subcategory).
        $latestCertificate = $latestOf(
            'employee_certificate_attests',
            'eca',
            ['eca.employee_id', 'eca.category_id', 'eca.sub_category_id']
        );

        $latestBankAccount = $latestOf(
            'employee_bank_accounts',
            'eba',
            [
                'eba.employee_id',
                'eba.bank_name',
                'eba.account_number',
                'eba.bank_code',
                'eba.branch_address',
                'eba.branch_city',
                'eba.branch_state',
                'eba.branch_country',
            ]
        );

        $latestSalary = $latestOf(
            'salary_basics',
            'sb',
            ['sb.employee_id', 'sb.basic_salary', 'sb.grade_pay_id']
        );

        $query = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('users', 'employees.id', '=', 'users.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
            ->leftJoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftJoinSub($latestBankAccount, 'eba', 'employees.id', '=', 'eba.employee_id')
            ->leftJoinSub($latestSalary, 'sb', 'employees.id', '=', 'sb.employee_id')
            ->leftJoin('gradepays', 'sb.grade_pay_id', '=', 'gradepays.id')
            ->leftJoinSub($latestCertificate, 'eca', 'employees.id', '=', 'eca.employee_id')
            ->leftJoin('category', 'eca.category_id', '=', 'category.id')
            ->leftJoin('subcategory', 'eca.sub_category_id', '=', 'subcategory.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.full_name_hi',
                'employees.contact_no',
                'employees.adhar_number',
                'employees.pan_number',
                'employees.email',
                'employees.staff_id',
                'employees.gender',
                'employees.group_name',
                'employees.date_of_birth',
                'employees.exit_date',
                'employees.joining_date',
                'employees.epic_no',
                'employees.address as emp_address',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'statuses.status_title as nature_of_employment',
                'users.username',
                'employee_types.name as employee_type_name',
                'disciplines.discipline_name',
                'eba.bank_name',
                'eba.account_number',
                'eba.bank_code as ifsc_code',
                'eba.branch_address',
                'eba.branch_city',
                'eba.branch_state',
                'eba.branch_country',
                'category.name as category_name',
                'subcategory.name as sub_category_name',
                'employee_address.pres_address',
                'employee_address.pres_city',
                'employee_address.pres_state',
                'sb.basic_salary',
                'gradepays.grade_pay_level',
                'gradepays.grade_pay_name'
            )
            ->where('employees.is_active', 1);

        // ---- Same restrictions / filters as the on-screen report ----
        if ($logged_user->role_users_id == 3) {
            $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
        }

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('employees.college_id', $request->college_id);
        }

        if (!empty($request->department_id) && $request->department_id != 0) {
            $query->where('employees.department_id', $request->department_id);
        }

        if (!empty($request->designation_id) && $request->designation_id != 0) {
            $query->where('employees.designation_id', $request->designation_id);
        }

        // ---- Same global search as the on-screen report ----
        $search = trim((string) $request->input('search', $request->input('search.value', '')));

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $like = '%' . $search . '%';

                foreach ([
                    'employees.first_name',
                    'employees.last_name',
                    'employees.full_name_hi',
                    'employees.contact_no',
                    'employees.adhar_number',
                    'employees.pan_number',
                    'employees.epic_no',
                    'employees.email',
                    'employees.staff_id',
                    'employees.group_name',
                    'employees.gender',
                    'employees.address',
                    'name_prefixes.prefix_name',
                    'colleges.name',
                    'departments.department_name',
                    'designations.designation_name',
                    'statuses.status_title',
                    'users.username',
                    'employee_types.name',
                    'disciplines.discipline_name',
                    'eba.bank_name',
                    'eba.account_number',
                    'eba.bank_code',
                    'eba.branch_address',
                    'eba.branch_city',
                    'eba.branch_state',
                    'employee_address.pres_address',
                    'employee_address.pres_city',
                    'employee_address.pres_state',
                    'category.name',
                    'subcategory.name',
                    'sb.basic_salary',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_name',
                ] as $column) {
                    $q->orWhere($column, 'like', $like);
                }
            });
        }

        $query->orderBy('employees.id');

        // Column definitions: exact 1..28 mapping with table column indices
        $allHeaders = [
            1 => 'Sr. No.',
            2 => 'Name',
            3 => 'Hindi Name',
            4 => 'College',
            5 => 'Department',
            6 => 'Discipline',
            7 => 'Designation',
            8 => 'Employee Category',
            9 => 'Nature of Employment',
            10 => 'UID',
            11 => 'Email ID',
            12 => 'Mobile No.',
            13 => 'Gender',
            14 => 'Date of Birth',
            15 => 'Join Date',
            16 => 'Retirement Date',
            17 => 'Aadhaar No',
            18 => 'PAN Card',
            19 => 'Voter ID',
            20 => 'Group',
            21 => 'Basic Pay Value',
            22 => 'Level',
            23 => 'Bank Name',
            24 => 'Branch Address',
            25 => 'Account No.',
            26 => 'IFSC No.',
            27 => 'Category',
            28 => 'Sub Category',
        ];

        // Agar admin ne columns select/deselect kiye hain toh wahi columns export honge
        $selectedColumns = [];
        if ($request->filled('columns')) {
            $colsInput = $request->input('columns');
            $colsArray = is_array($colsInput) ? $colsInput : explode(',', (string) $colsInput);
            foreach ($colsArray as $col) {
                $c = intval($col);
                if (isset($allHeaders[$c])) {
                    $selectedColumns[] = $c;
                }
            }
        }

        // Agar koi column select nahi kiya ya sare selected hain
        if (empty($selectedColumns)) {
            $selectedColumns = array_keys($allHeaders);
        }

        $headers = [];
        foreach ($selectedColumns as $colIdx) {
            $headers[] = $allHeaders[$colIdx];
        }

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray($headers, null, 'A1');

        $rowNumber = 2;
        $srNo = 1;
        $buffer = [];

        // NULL ke saath-saath khali STRING ('') ko bhi '---' me convert karta hai.
        // Zaruri hai, kyunki kuch columns (email, hindi name) me DB me '' pada
        // hota hai — `?? '---'` us par nahi lagta, aur PhpSpreadsheet khali
        // cell ko XML me likhta hi nahi, jisse Excel me blank dikhta hai.
        $val = function ($v) {
            return ($v === null || trim((string) $v) === '') ? '---' : $v;
        };

        // Chunked read: poori table memory me load nahi hoti
        $query->chunk(2000, function ($rows) use (&$buffer, &$rowNumber, &$srNo, $sheet, $val, $selectedColumns) {
            foreach ($rows as $row) {
                $fullName = trim(
                    ($row->prefix_name ? $row->prefix_name . ' ' : '')
                    . $row->first_name . ' ' . $row->last_name
                );

                $formatExportDate = function ($v) {
                    if (empty($v) || str_contains((string) $v, '-0001') || $v == '0000-00-00') {
                        return '---';
                    }
                    $parsed = \App\Services\CelebrationService::parseFlexibleDate($v);
                    return $parsed ? $parsed->format('d/m/Y') : '---';
                };

                $dob = $formatExportDate($row->date_of_birth);
                $exitDate = $formatExportDate($row->exit_date);
                $joiningDate = $formatExportDate($row->joining_date);

                // Bank ka branch address + city/state/country ko ek me jod do
                $branchParts = array_filter([
                    $row->branch_address ?? null,
                    $row->branch_city ?? null,
                    $row->branch_state ?? null,
                    $row->branch_country ?? null,
                ], function ($v) {
                    return $v !== null && trim((string) $v) !== '';
                });
                $branchAddress = !empty($branchParts)
                    ? implode(', ', $branchParts)
                    : '---';

                // Har column ka data map karte hain
                $rowMap = [
                    1 => $srNo,
                    2 => $val($fullName),
                    3 => $val($row->full_name_hi),
                    4 => $val($row->college_name),
                    5 => $val($row->department_name),
                    6 => $val($row->discipline_name),
                    7 => $val($row->designation_name),
                    8 => $val($row->employee_type_name),
                    9 => $val($row->nature_of_employment),
                    10 => $val($row->staff_id ?: $row->username),
                    11 => $val($row->email),
                    12 => $val($row->contact_no),
                    13 => $val($row->gender),
                    14 => $dob,
                    15 => $joiningDate,
                    16 => $exitDate,
                    17 => $val($row->adhar_number),
                    18 => $val($row->pan_number),
                    19 => $val($row->epic_no),
                    20 => $val($row->group_name),
                    21 => !empty($row->basic_salary) ? number_format($row->basic_salary, 2) : '0.00',
                    22 => $val($row->grade_pay_level ?: $row->grade_pay_name),
                    23 => $val($row->bank_name),
                    24 => $branchAddress,
                    25 => $val($row->account_number),
                    26 => $val($row->ifsc_code),
                    27 => $val($row->category_name),
                    28 => $val($row->sub_category_name),
                ];

                $exportRow = [];
                foreach ($selectedColumns as $colIdx) {
                    $exportRow[] = $rowMap[$colIdx] ?? '---';
                }
                $buffer[] = $exportRow;
                $srNo++;
            }

            if (!empty($buffer)) {
                $sheet->fromArray($buffer, null, 'A' . $rowNumber);
                $rowNumber += count($buffer);
                $buffer = [];
            }
        });

        // ---- Formatting ----
        // NOTE: Is PhpSpreadsheet version me Font::setColor() aur
        // Fill::getStartColor() dono 'Color' OBJECT accept karte hain, plain
        // string nahi. Isliye Color::COLOR_WHITE (jo ek string constant hai)
        // seedha pass karne par TypeError aata tha:
        //   "setColor(): Argument #1 ($color) must be of type Color, string given"
        // NOTE 1: range('A', 'AA') BEHAD BEHAD galat hai — PHP ka range()
        // string columns me 'A' se 'AA' tak nahi jaata (kyunki width badh jaati
        // hai), wo sirf ['A'] return karta hai. Isliye column letters
        // Coordinate::stringFromColumnIndex() se generate karte hain.
        //
        // NOTE 2: Is PhpSpreadsheet version me stringFromColumnIndex() 1-BASED
        // hai (index 1 = 'A', index 27 = 'AA'; index 0 galat 'Z' deta hai).
        // Isiliye loop 1 se shuru hota hai, warna last column 'AA' styling
        // aur auto-size dono se chhoot jaata hai.
        $colCount = count($headers);
        $lastCol = Coordinate::stringFromColumnIndex($colCount);

        $headerStyle = $sheet->getStyle('A1:' . $lastCol . '1');
        $headerStyle->getFont()->setBold(true);
        $headerStyle->getFont()->setColor(new Color(Color::COLOR_WHITE));
        $headerStyle->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setARGB('FF2D50A9');

        for ($i = 1; $i <= $colCount; $i++) {
            $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($i))->setAutoSize(true);
        }

        $sheet->freezePane('A2');

        $fileName = 'employee_detail_report_' . date('Y-m-d_His') . '.xlsx';

        // tempnam() file bana deta hai; humein sirf ek unique path chahiye
        $tempPath = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR
            . 'emp_xlsx_' . uniqid('', true) . '.xlsx';

        $writer = new Xlsx($spreadsheet);
        $writer->save($tempPath);

        // Memory free karke download bhejein
        $spreadsheet->disconnectWorksheets();
        unset($spreadsheet);

        $response = response()->download($tempPath, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);

        // Download ke baad temp file hata do
        return $response->deleteFileAfterSend(true);
    }

    /**
     * Document Report
     */
    public function documentReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
            $designations = designation::select('id', 'designation_name')->get();
        } else {
            $colleges = College::all(['id', 'name']);
            $designations = designation::select('id', 'designation_name')->get();
        }
        $document_types = DocumentType::select('id', 'document_type')->get();

        if ($request->ajax()) {
            $query = DB::table('employee_documents')
                ->join('employees', 'employee_documents.employee_id', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('document_types', 'employee_documents.document_type_id', '=', 'document_types.id')
                ->leftJoin('users', 'employees.id', '=', 'users.id')
                ->select(
                    'employee_documents.id',
                    'employee_documents.employee_id',
                    'employee_documents.document_type_id',
                    'employee_documents.document_title',
                    'employee_documents.description as document_description',
                    'employee_documents.document_file',
                    'employee_documents.expiry_date',
                    'employee_documents.is_notify',
                    'document_types.document_type',
                    'employees.first_name',
                    'employees.last_name',
                    'employees.staff_id',
                    'employees.gender',
                    'employees.email',
                    'employees.contact_no',
                    'employees.whatsapp_id',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'users.username',
                    'users.profile_photo'
                );

            if ($logged_user->role_users_id == 3) {
                $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
            }

            if (!empty($request->college_id) && $request->college_id != 0) {
                $query->where('employees.college_id', $request->college_id);
            }

            if (!empty($request->department_id) && $request->department_id != 0) {
                $query->where('employees.department_id', $request->department_id);
            }

            if (!empty($request->designation_id) && $request->designation_id != 0) {
                $query->where('employees.designation_id', $request->designation_id);
            }

            if (!empty($request->document_type_id) && $request->document_type_id != 0) {
                $query->where('employee_documents.document_type_id', $request->document_type_id);
            }

            $search = trim((string) $request->input('search.value', ''));
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $like = '%' . $search . '%';
                    $q->where('employees.first_name', 'like', $like)
                        ->orWhere('employees.last_name', 'like', $like)
                        ->orWhere('employees.staff_id', 'like', $like)
                        ->orWhere('employees.email', 'like', $like)
                        ->orWhere('employees.contact_no', 'like', $like)
                        ->orWhere('document_types.document_type', 'like', $like)
                        ->orWhere('employee_documents.document_title', 'like', $like)
                        ->orWhere('colleges.name', 'like', $like)
                        ->orWhere('departments.department_name', 'like', $like)
                        ->orWhere('designations.designation_name', 'like', $like);
                });
            }

            return datatables()->of($query)
                ->setRowId(fn($row) => $row->id)
                ->addColumn('name', function ($row) {
                    $photoUrl = (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo)))
                        ? asset('uploads/profile_photos/' . $row->profile_photo)
                        : asset('uploads/profile_photos/avatar.jpg');

                    $profile_photo = '<img src="' . $photoUrl . '" class="profile-photo avatar-img" style="width:40px; height:40px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.1);"/>';

                    $fullName = trim(($row->prefix_name ? $row->prefix_name . ' ' : '') . $row->first_name . ' ' . $row->last_name);
                    $nameLink = '<a href="' . route('employees.show', $row->employee_id) . '" class="full_name" target="_blank">' . e($fullName) . '</a>';
                    $uid = e(strtoupper($row->username ?? $row->staff_id ?? 'N/A'));
                    $gender = e($row->gender ?? 'N/A');

                    return "<div class='employee-profile-cell'>
                                <div class='employee-avatar'>" . $profile_photo . '</div>
                                <div class="employee-profile-details">
                                    ' . $nameLink . '
                                    <span class="employee-meta"><strong>UID:</strong> ' . $uid . '</span>
                                    <span class="employee-meta"><strong>Gender:</strong> ' . $gender . '</span>
                                </div>
                            </div>';
                })
                ->addColumn('institute', function ($row) {
                    return '<div class="employee-institute-cell">
                                <div><strong>College/Institute/University:</strong> ' . e($row->college_name ?? 'N/A') . '</div>
                                <div><strong>Department:</strong> ' . e($row->department_name ?? 'N/A') . '</div>
                                <div><strong>Designation:</strong> ' . e($row->designation_name ?? 'N/A') . '</div>
                            </div>';
                })
                ->addColumn('contact', function ($row) {
                    $email = e($row->email ?? 'N/A');
                    $phone = e($row->contact_no ?? 'N/A');
                    $whatsapp = e($row->whatsapp_id ?? '');
                    $whatsappLine = $whatsapp !== '' ? '<span><i class="fa fa-whatsapp"></i> ' . $whatsapp . '</span>' : '';

                    return '<div class="employee-contact-cell">
                                <span><i class="fa fa-envelope"></i> ' . $email . '</span>
                                <span><i class="fa fa-phone"></i> ' . $phone . '</span>
                                ' . $whatsappLine . '
                            </div>';
                })
                ->addColumn('document_type', function ($row) {
                    $docTypeName = $row->document_type ?? 'Other Document';
                    return '<span class="badge badge-primary px-3 py-2" style="border-radius:20px; font-weight:600; font-size:12px; background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color:#fff; box-shadow:0 2px 6px rgba(79,70,229,0.3);">' . e($docTypeName) . '</span>';
                })
                ->addColumn('document_title', function ($row) {
                    $title = '<strong>' . e($row->document_title ?? 'Untitled') . '</strong>';
                    if (!empty($row->document_description)) {
                        $title .= '<div class="text-muted small mt-1" style="max-width:200px; white-space:normal;">' . e($row->document_description) . '</div>';
                    }
                    return $title;
                })
                ->addColumn('expiry_date', function ($row) {
                    if (!empty($row->expiry_date) && !in_array($row->expiry_date, ['0000-00-00', '-0001-11-30', '30-11--0001'])) {
                        return '<span class="badge badge-light border text-dark px-2 py-1" style="font-weight:600;">' . Carbon::parse($row->expiry_date)->format('d-m-Y') . '</span>';
                    }
                    return '<span class="text-muted">N/A</span>';
                })
                ->addColumn('document_file', function ($row) {
                    if (!empty($row->document_file)) {
                        $fileUrl = asset('uploads/document_documents/' . $row->document_file);
                        return '<a href="' . $fileUrl . '" target="_blank" class="btn btn-sm btn-outline-primary" style="border-radius:20px; font-weight:600; padding:4px 12px; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(0,0,0,0.06);">
                                    <i class="fa fa-file-pdf-o text-danger"></i> View Document
                                </a>';
                    }
                    return '<span class="badge badge-secondary px-2 py-1" style="border-radius:12px; opacity:0.8;">No File</span>';
                })
                ->addColumn('action', function ($row) {
                    return '<div class="employee-action-cell">
                                <a href="' . route('employees.show', $row->employee_id) . '" class="action-gear-btn" data-toggle="tooltip" title="View Employee Profile" target="_blank">
                                    <i class="fa fa-eye"></i>
                                </a>
                            </div>';
                })
                ->rawColumns(['name', 'institute', 'contact', 'document_type', 'document_title', 'expiry_date', 'document_file', 'action'])
                ->make(true);
        }

        return view('report.document_report', compact('colleges', 'designations', 'document_types'));
    }

    /**
     * Qualification Report
     */
    public function qualificationReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
            $designations = designation::select('id', 'designation_name')->get();
        } else {
            $colleges = College::all(['id', 'name']);
            $designations = designation::select('id', 'designation_name')->get();
        }

        if ($request->ajax()) {
            $query = DB::table('employee_qualificaitons')
                ->join('employees', 'employee_qualificaitons.employee_id', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
                ->leftJoin('users', 'employees.id', '=', 'users.id')
                ->select(
                    'employee_qualificaitons.id',
                    'employee_qualificaitons.employee_id',
                    'employee_qualificaitons.institution_name',
                    'employee_qualificaitons.board',
                    'employee_qualificaitons.passing_year',
                    'employee_qualificaitons.marks',
                    'employee_qualificaitons.mode_of_education',
                    'employee_qualificaitons.degree_certificate_no',
                    'employee_qualificaitons.qualification_document',
                    'employee_qualificaitons.status as qual_status',
                    'employee_qualificaitons.title as thesis_title',
                    'qualification_education_levels.name as education_level_name',
                    'employees.first_name',
                    'employees.last_name',
                    'employees.staff_id',
                    'employees.gender',
                    'employees.email',
                    'employees.contact_no',
                    'employees.whatsapp_id',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'users.username',
                    'users.profile_photo'
                );

            if ($logged_user->role_users_id == 3) {
                $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
            }

            if (!empty($request->college_id) && $request->college_id != 0) {
                $query->where('employees.college_id', $request->college_id);
            }

            if (!empty($request->department_id) && $request->department_id != 0) {
                $query->where('employees.department_id', $request->department_id);
            }

            if (!empty($request->designation_id) && $request->designation_id != 0) {
                $query->where('employees.designation_id', $request->designation_id);
            }

            $search = trim((string) $request->input('search.value', ''));
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $like = '%' . $search . '%';
                    $q->where('employees.first_name', 'like', $like)
                        ->orWhere('employees.last_name', 'like', $like)
                        ->orWhere('employees.staff_id', 'like', $like)
                        ->orWhere('employees.email', 'like', $like)
                        ->orWhere('employees.contact_no', 'like', $like)
                        ->orWhere('qualification_education_levels.name', 'like', $like)
                        ->orWhere('employee_qualificaitons.institution_name', 'like', $like)
                        ->orWhere('employee_qualificaitons.board', 'like', $like)
                        ->orWhere('employee_qualificaitons.passing_year', 'like', $like)
                        ->orWhere('colleges.name', 'like', $like)
                        ->orWhere('departments.department_name', 'like', $like)
                        ->orWhere('designations.designation_name', 'like', $like);
                });
            }

            return datatables()->of($query)
                ->setRowId(fn($row) => $row->id)
                ->addColumn('name', function ($row) {
                    $photoUrl = (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo)))
                        ? asset('uploads/profile_photos/' . $row->profile_photo)
                        : asset('uploads/profile_photos/avatar.jpg');

                    $profile_photo = '<img src="' . $photoUrl . '" class="profile-photo avatar-img" style="width:40px; height:40px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.1);"/>';

                    $fullName = trim(($row->prefix_name ? $row->prefix_name . ' ' : '') . $row->first_name . ' ' . $row->last_name);
                    $nameLink = '<a href="' . route('employees.show', $row->employee_id) . '" class="full_name" target="_blank">' . e($fullName) . '</a>';
                    $uid = e(strtoupper($row->username ?? $row->staff_id ?? 'N/A'));
                    $gender = e($row->gender ?? 'N/A');

                    return "<div class='employee-profile-cell'>
                                <div class='employee-avatar'>" . $profile_photo . '</div>
                                <div class="employee-profile-details">
                                    ' . $nameLink . '
                                    <span class="employee-meta"><strong>UID:</strong> ' . $uid . '</span>
                                    <span class="employee-meta"><strong>Gender:</strong> ' . $gender . '</span>
                                </div>
                            </div>';
                })
                ->addColumn('institute', function ($row) {
                    return '<div class="employee-institute-cell">
                                <div><strong>College/Institute/University:</strong> ' . e($row->college_name ?? 'N/A') . '</div>
                                <div><strong>Department:</strong> ' . e($row->department_name ?? 'N/A') . '</div>
                                <div><strong>Designation:</strong> ' . e($row->designation_name ?? 'N/A') . '</div>
                            </div>';
                })
                ->addColumn('contact', function ($row) {
                    $email = e($row->email ?? 'N/A');
                    $phone = e($row->contact_no ?? 'N/A');
                    $whatsapp = e($row->whatsapp_id ?? '');
                    $whatsappLine = $whatsapp !== '' ? '<span><i class="fa fa-whatsapp"></i> ' . $whatsapp . '</span>' : '';

                    return '<div class="employee-contact-cell">
                                <span><i class="fa fa-envelope"></i> ' . $email . '</span>
                                <span><i class="fa fa-phone"></i> ' . $phone . '</span>
                                ' . $whatsappLine . '
                            </div>';
                })
                ->addColumn('education_level', function ($row) {
                    $levelName = $row->education_level_name ?? 'Qualification';
                    $html = '<span class="badge badge-success px-3 py-2" style="border-radius:20px; font-weight:600; font-size:12px; background:linear-gradient(135deg, #059669 0%, #10b981 100%); color:#fff; box-shadow:0 2px 6px rgba(16,185,129,0.3);">' . e($levelName) . '</span>';
                    if (!empty($row->mode_of_education)) {
                        $html .= '<div class="text-muted small mt-1"><i class="fa fa-graduation-cap text-success mr-1"></i>' . e($row->mode_of_education) . '</div>';
                    }
                    return $html;
                })
                ->addColumn('institution_board', function ($row) {
                    $inst = e($row->institution_name ?? '');
                    $board = e($row->board ?? '');
                    $out = '<strong>' . ($inst ?: ($board ?: 'N/A')) . '</strong>';
                    if ($inst && $board && $inst !== $board) {
                        $out .= '<div class="text-muted small mt-1">Board: ' . $board . '</div>';
                    }
                    if (!empty($row->thesis_title)) {
                        $out .= '<div class="text-info small mt-1">Title: ' . e($row->thesis_title) . '</div>';
                    }
                    return '<div style="max-width:220px; white-space:normal;">' . $out . '</div>';
                })
                ->addColumn('passing_year_marks', function ($row) {
                    $year = $row->passing_year ? 'Year: <strong>' . e($row->passing_year) . '</strong>' : 'Year: N/A';
                    $marks = $row->marks ? '<div class="text-muted small">Marks: <strong>' . e($row->marks) . '%</strong></div>' : '';
                    $cert = $row->degree_certificate_no ? '<div class="text-muted small">Cert No: ' . e($row->degree_certificate_no) . '</div>' : '';
                    return '<div>' . $year . $marks . $cert . '</div>';
                })
                ->addColumn('qualification_document', function ($row) {
                    if (!empty($row->qualification_document)) {
                        $fileUrl = asset('uploads/qualifications/' . $row->qualification_document);
                        return '<a href="' . $fileUrl . '" target="_blank" class="btn btn-sm btn-outline-primary" style="border-radius:20px; font-weight:600; padding:4px 12px; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(0,0,0,0.06);">
                                    <i class="fa fa-file-pdf-o text-danger"></i> View Certificate
                                </a>';
                    }
                    return '<span class="badge badge-secondary px-2 py-1" style="border-radius:12px; opacity:0.8;">No File</span>';
                })
                ->addColumn('action', function ($row) {
                    return '<div class="employee-action-cell">
                                <a href="' . route('employees.show', $row->employee_id) . '" class="action-gear-btn" data-toggle="tooltip" title="View Employee Profile" target="_blank">
                                    <i class="fa fa-eye"></i>
                                </a>
                            </div>';
                })
                ->rawColumns(['name', 'institute', 'contact', 'education_level', 'institution_board', 'passing_year_marks', 'qualification_document', 'action'])
                ->make(true);
        }

        return view('report.qualification_report', compact('colleges', 'designations'));
    }

    /**
     * Bank Details Report
     */
    public function bankDetailsReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user && $logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get(['id', 'name']);
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {
            $hasEmployeeFilter = !empty($request->employee_id) && $request->employee_id != 0;

            if ($hasEmployeeFilter) {
                // Check if the selected employee has any records in employee_bank_accounts
                $hasBank = DB::table('employee_bank_accounts')
                    ->where('employee_id', $request->employee_id)
                    ->exists();

                if (!$hasBank) {
                    // Fallback to employee row so admin sees the employee clearly with "Not Added"
                    $query = DB::table('employees')
                        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->where('employees.id', $request->employee_id)
                        ->select(
                            DB::raw('0 as id'),
                            'employees.id as employee_id',
                            DB::raw('NULL as account_holder_name'),
                            DB::raw('NULL as account_number'),
                            DB::raw('NULL as bank_name'),
                            DB::raw('NULL as bank_code'),
                            DB::raw('NULL as branch_address'),
                            DB::raw('NULL as branch_city'),
                            DB::raw('NULL as branch_state'),
                            DB::raw('NULL as branch_country'),
                            'employees.first_name',
                            'employees.last_name',
                            'employees.staff_id',
                            'employees.email',
                            'employees.contact_no',
                            'name_prefixes.prefix_name',
                            'colleges.name as college_name',
                            'departments.department_name',
                            'designations.designation_name',
                            'users.profile_photo'
                        );
                } else {
                    $query = DB::table('employee_bank_accounts')
                        ->join('employees', 'employee_bank_accounts.employee_id', '=', 'employees.id')
                        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                        ->leftJoin('users', 'employees.id', '=', 'users.id')
                        ->where('employees.id', $request->employee_id)
                        ->select(
                            'employee_bank_accounts.id',
                            'employee_bank_accounts.employee_id',
                            'employee_bank_accounts.account_holder_name',
                            'employee_bank_accounts.account_number',
                            'employee_bank_accounts.bank_name',
                            'employee_bank_accounts.bank_code',
                            'employee_bank_accounts.branch_address',
                            'employee_bank_accounts.branch_city',
                            'employee_bank_accounts.branch_state',
                            'employee_bank_accounts.branch_country',
                            'employees.first_name',
                            'employees.last_name',
                            'employees.staff_id',
                            'employees.email',
                            'employees.contact_no',
                            'name_prefixes.prefix_name',
                            'colleges.name as college_name',
                            'departments.department_name',
                            'designations.designation_name',
                            'users.profile_photo'
                        );
                }
            } else {
                // College, Department, or All Employees
                $query = DB::table('employee_bank_accounts')
                    ->join('employees', 'employee_bank_accounts.employee_id', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                    ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                    ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                    ->leftJoin('users', 'employees.id', '=', 'users.id')
                    ->select(
                        'employee_bank_accounts.id',
                        'employee_bank_accounts.employee_id',
                        'employee_bank_accounts.account_holder_name',
                        'employee_bank_accounts.account_number',
                        'employee_bank_accounts.bank_name',
                        'employee_bank_accounts.bank_code',
                        'employee_bank_accounts.branch_address',
                        'employee_bank_accounts.branch_city',
                        'employee_bank_accounts.branch_state',
                        'employee_bank_accounts.branch_country',
                        'employees.first_name',
                        'employees.last_name',
                        'employees.staff_id',
                        'employees.email',
                        'employees.contact_no',
                        'name_prefixes.prefix_name',
                        'colleges.name as college_name',
                        'departments.department_name',
                        'designations.designation_name',
                        'users.profile_photo'
                    );

                if ($logged_user && $logged_user->role_users_id == 3) {
                    $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
                }

                if (!empty($request->college_id) && $request->college_id != 0) {
                    $query->where('employees.college_id', $request->college_id);
                }

                if (!empty($request->department_id) && $request->department_id != 0) {
                    $query->where('employees.department_id', $request->department_id);
                }
            }

            $search = trim((string) $request->input('search.value', ''));
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $like = '%' . $search . '%';
                    $q->where('employees.first_name', 'like', $like)
                        ->orWhere('employees.last_name', 'like', $like)
                        ->orWhere('employees.staff_id', 'like', $like)
                        ->orWhere('employees.email', 'like', $like)
                        ->orWhere('employees.contact_no', 'like', $like)
                        ->orWhere('employee_bank_accounts.account_holder_name', 'like', $like)
                        ->orWhere('employee_bank_accounts.account_number', 'like', $like)
                        ->orWhere('employee_bank_accounts.bank_name', 'like', $like)
                        ->orWhere('employee_bank_accounts.bank_code', 'like', $like)
                        ->orWhere('employee_bank_accounts.branch_address', 'like', $like)
                        ->orWhere('employee_bank_accounts.branch_city', 'like', $like)
                        ->orWhere('colleges.name', 'like', $like)
                        ->orWhere('departments.department_name', 'like', $like)
                        ->orWhere('designations.designation_name', 'like', $like);
                });
            }

            return datatables()->of($query)
                ->setRowId(fn($row) => $row->id ?: ('emp_' . $row->employee_id))
                ->addColumn('name', function ($row) {
                    $photoUrl = (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo)))
                        ? asset('uploads/profile_photos/' . $row->profile_photo)
                        : asset('uploads/profile_photos/avatar.jpg');

                    $prefix = !empty($row->prefix_name) ? e($row->prefix_name) . ' ' : '';
                    $fullName = e(trim($prefix . $row->first_name . ' ' . ($row->last_name ?? '')));
                    $staffId = !empty($row->staff_id) ? e($row->staff_id) : '—';
                    $contact = !empty($row->contact_no) ? e($row->contact_no) : (!empty($row->email) ? e($row->email) : '');

                    return '<div class="d-flex align-items-center" style="gap: 10px;">
                                <img src="' . $photoUrl . '" class="rounded-circle" style="width: 38px; height: 38px; object-fit: cover; border: 2px solid #DDD6FE; box-shadow: 0 2px 6px rgba(124, 58, 237, 0.15);" alt="' . $fullName . '" onerror="this.src=\'' . asset('uploads/profile_photos/avatar.jpg') . '\'">
                                <div style="line-height: 1.25;">
                                    <div class="font-weight-bold text-dark" style="font-size: 13.5px;">' . $fullName . '</div>
                                    <div class="text-muted" style="font-size: 11.5px;"><span class="badge badge-light-primary text-primary font-weight-bold" style="background: #EDE9FE; color: #6D28D9; border-radius: 4px; padding: 1px 6px;">' . $staffId . '</span>' . ($contact ? ' • ' . $contact : '') . '</div>
                                </div>
                            </div>';
                })
                ->addColumn('institute', function ($row) {
                    $college = !empty($row->college_name) ? e($row->college_name) : '—';
                    $department = !empty($row->department_name) ? e($row->department_name) : '—';
                    $designation = !empty($row->designation_name) ? e($row->designation_name) : '—';

                    return '<div style="line-height: 1.35;">
                                <div class="font-weight-bold text-dark" style="font-size: 12.5px;">' . $college . '</div>
                                <div class="text-muted" style="font-size: 11.5px;">' . $department . ' <span class="text-secondary">• ' . $designation . '</span></div>
                            </div>';
                })
                ->addColumn('account_holder_name', function ($row) {
                    if (empty($row->account_holder_name)) {
                        return '<span class="text-muted">—</span>';
                    }
                    return '<span class="font-weight-bold text-dark" style="font-size: 13px;">' . e($row->account_holder_name) . '</span>';
                })
                ->addColumn('bank_name', function ($row) {
                    if (empty($row->bank_name)) {
                        return '<span class="badge badge-warning text-dark font-weight-bold px-2 py-1" style="background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; border-radius: 6px;"><i class="fa fa-exclamation-circle mr-1"></i>' . __('Not Added') . '</span>';
                    }
                    return '<div class="d-flex align-items-center" style="gap: 6px;">
                                <span class="badge-bank-icon" style="background: #EDE9FE; color: #7C3AED; width: 26px; height: 26px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px;"><i class="fa fa-university"></i></span>
                                <span class="font-weight-bold text-primary" style="font-size: 13px;">' . e($row->bank_name) . '</span>
                            </div>';
                })
                ->addColumn('account_number', function ($row) {
                    if (empty($row->account_number)) {
                        return '<span class="text-muted">—</span>';
                    }
                    $acc = e($row->account_number);
                    return '<div class="d-flex align-items-center" style="gap: 6px;">
                                <code class="font-weight-bold text-dark" style="font-size: 13px; background: #EEF2FF; color: #3730A3; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px; border: 1px solid #C7D2FE;">' . $acc . '</code>
                                <button type="button" class="btn btn-sm btn-light copy-btn" data-clipboard-text="' . $acc . '" title="' . __('Copy Account Number') . '" style="padding: 2px 6px; font-size: 11px; border: 1px solid #E2E8F0; border-radius: 4px; color: #64748B;">
                                    <i class="fa fa-copy"></i>
                                </button>
                            </div>';
                })
                ->addColumn('bank_code', function ($row) {
                    if (empty($row->bank_code)) {
                        return '<span class="text-muted">—</span>';
                    }
                    $ifsc = e($row->bank_code);
                    return '<div class="d-flex align-items-center" style="gap: 6px;">
                                <span class="badge badge-pill badge-info px-2 py-1 font-weight-bold" style="background: #E0F2FE; color: #0369A1; border: 1px solid #BAE6FD; font-size: 11.5px; letter-spacing: 0.6px;">' . $ifsc . '</span>
                                <button type="button" class="btn btn-sm btn-light copy-btn" data-clipboard-text="' . $ifsc . '" title="' . __('Copy IFSC Code') . '" style="padding: 2px 6px; font-size: 11px; border: 1px solid #E2E8F0; border-radius: 4px; color: #64748B;">
                                    <i class="fa fa-copy"></i>
                                </button>
                            </div>';
                })
                ->addColumn('branch_address', function ($row) {
                    $parts = array_filter([$row->branch_address, $row->branch_city, $row->branch_state, $row->branch_country]);
                    if (empty($parts)) {
                        return '<span class="text-muted">—</span>';
                    }
                    $full = e(implode(', ', $parts));
                    return '<div style="max-width: 260px; font-size: 12px; line-height: 1.35;" title="' . $full . '">' . $full . '</div>';
                })
                ->addColumn('action', function ($row) {
                    $viewUrl = route('employees.show', $row->employee_id) . '#Bank_account';
                    return '<div class="employee-action-cell">
                                <a href="' . $viewUrl . '" class="action-gear-btn" data-toggle="tooltip" title="' . __('View Employee Profile & Bank') . '" target="_blank">
                                    <i class="fa fa-eye"></i>
                                </a>
                            </div>';
                })
                ->rawColumns(['name', 'institute', 'account_holder_name', 'bank_name', 'account_number', 'bank_code', 'branch_address', 'action'])
                ->make(true);
        }

        return view('report.bank_details_report', compact('colleges'));
    }

    /**
     * Bank Details Report - Dynamic Departments for selected college
     */
    public function bankReportGetDepartments(Request $request)
    {
        $logged_user = auth()->user();
        $query = DB::table('departments')->select('id', 'department_name');

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('college_id', $request->college_id);
        } elseif ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('college_id', explode(',', $logged_user->college_id));
        }

        $departments = $query->orderBy('department_name')->get();
        return response()->json($departments);
    }

    /**
     * Bank Details Report - Dynamic Employees for selected college and department
     */
    public function bankReportGetEmployees(Request $request)
    {
        $logged_user = auth()->user();
        $query = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'name_prefixes.prefix_name'
            );

        if ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
        }

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('employees.college_id', $request->college_id);
        }

        if (!empty($request->department_id) && $request->department_id != 0) {
            $query->where('employees.department_id', $request->department_id);
        }

        $employees = $query->orderBy('employees.first_name')->get();
        return response()->json($employees);
    }

    /**
     * Nominee Details Report
     */
    public function nomineeDetailsReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user && $logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get(['id', 'name']);
        } else {
            $colleges = College::all(['id', 'name']);
        }

        if ($request->ajax()) {
            $employeeId = $request->employee_id;

            if (empty($employeeId)) {
                return datatables()->of(collect([]))->make(true);
            }

            $query = DB::table('employee_nominee')
                ->where('employee_id', $employeeId)
                ->select(
                    'id',
                    'employee_id',
                    'nominee_name',
                    'nominee_gender',
                    'nominee_relation',
                    'nominee_aadhar_no',
                    'nominee_pan_no',
                    'nominee_epic_no',
                    'nominee_dob',
                    'nominee_mobile_no',
                    'nominee_share',
                    'pwbd',
                    'address',
                    'death_cum_retirement_gratuity',
                    'death_cum_retirement_gratuity_share',
                    'created_at'
                );

            return datatables()->of($query)
                ->setRowId(fn($row) => $row->id)
                ->addColumn('nominee_name_col', function ($row) {
                    $genderBadge = '';
                    if (!empty($row->nominee_gender)) {
                        $isFemale = strtolower($row->nominee_gender) === 'female';
                        $genderBadge = '<span class="badge ml-1 px-2 py-0" style="background: ' . ($isFemale ? '#FCE7F3; color: #BE185D' : '#E0F2FE; color: #0369A1') . '; font-size: 11px; border-radius: 4px;">' . e($row->nominee_gender) . '</span>';
                    }
                    return '<div class="d-flex align-items-center" style="gap: 6px;">
                                <span class="font-weight-bold text-dark" style="font-size: 13.5px;">' . e($row->nominee_name) . '</span>' . $genderBadge . '
                            </div>';
                })
                ->addColumn('relation', function ($row) {
                    if (empty($row->nominee_relation)) return '<span class="text-muted">—</span>';
                    return '<span class="badge badge-pill font-weight-bold px-2 py-1" style="background: #EDE9FE; color: #6D28D9; font-size: 11.5px; border: 1px solid #DDD6FE;">' . e($row->nominee_relation) . '</span>';
                })
                ->addColumn('dob_age', function ($row) {
                    if (empty($row->nominee_dob)) return '<span class="text-muted">—</span>';
                    try {
                        $dob = Carbon::parse($row->nominee_dob);
                        $age = $dob->age;
                        return '<div style="line-height: 1.25;">
                                    <div class="font-weight-bold text-dark" style="font-size: 12.5px;">' . $dob->format('d-m-Y') . '</div>
                                    <div class="text-muted" style="font-size: 11px;">' . $age . ' ' . __('Years') . '</div>
                                </div>';
                    } catch (\Exception $e) {
                        return e($row->nominee_dob);
                    }
                })
                ->addColumn('mobile_no', function ($row) {
                    if (empty($row->nominee_mobile_no)) return '<span class="text-muted">—</span>';
                    return '<a href="tel:' . e($row->nominee_mobile_no) . '" class="text-primary font-weight-bold" style="text-decoration: none;"><i class="fa fa-phone mr-1"></i>' . e($row->nominee_mobile_no) . '</a>';
                })
                ->addColumn('gov_ids', function ($row) {
                    $html = '<div style="line-height: 1.4; font-size: 11.5px;">';
                    if (!empty($row->nominee_aadhar_no)) {
                        $html .= '<div><span class="text-muted font-weight-bold">Aadhaar:</span> <code style="color: #4338CA;">' . e($row->nominee_aadhar_no) . '</code></div>';
                    }
                    if (!empty($row->nominee_pan_no)) {
                        $html .= '<div><span class="text-muted font-weight-bold">PAN:</span> <code style="color: #065F46;">' . e($row->nominee_pan_no) . '</code></div>';
                    }
                    if (!empty($row->nominee_epic_no)) {
                        $html .= '<div><span class="text-muted font-weight-bold">EPIC:</span> <code style="color: #92400E;">' . e($row->nominee_epic_no) . '</code></div>';
                    }
                    if (empty($row->nominee_aadhar_no) && empty($row->nominee_pan_no) && empty($row->nominee_epic_no)) {
                        $html .= '<span class="text-muted">—</span>';
                    }
                    $html .= '</div>';
                    return $html;
                })
                ->addColumn('share', function ($row) {
                    $share = floatval($row->nominee_share ?? 0);
                    return '<span class="badge font-weight-bold px-2 py-1" style="background: #D1FAE5; color: #065F46; border: 1px solid #A7F3D0; font-size: 13px; border-radius: 6px;">' . $share . '%</span>';
                })
                ->addColumn('gratuity', function ($row) {
                    $isYes = strtolower($row->death_cum_retirement_gratuity ?? '') === 'yes';
                    if ($isYes) {
                        $share = floatval($row->death_cum_retirement_gratuity_share ?? 0);
                        return '<div style="line-height: 1.25;"><span class="badge badge-success font-weight-bold px-2 py-0" style="font-size: 11px;">' . __('Yes') . '</span><div class="text-muted" style="font-size: 11px;">' . $share . '% ' . __('Share') . '</div></div>';
                    }
                    return '<span class="badge badge-light text-muted font-weight-bold px-2 py-0" style="font-size: 11px;">' . __('No') . '</span>';
                })
                ->addColumn('pwbd', function ($row) {
                    $isYes = strtolower($row->pwbd ?? '') === 'yes';
                    if ($isYes) {
                        return '<span class="badge badge-warning font-weight-bold px-2 py-1" style="background: #FEF3C7; color: #92400E; font-size: 11px;">' . __('Yes') . '</span>';
                    }
                    return '<span class="badge badge-light text-muted px-2 py-1" style="font-size: 11px;">' . __('No') . '</span>';
                })
                ->addColumn('address_col', function ($row) {
                    if (empty($row->address)) return '<span class="text-muted">—</span>';
                    return '<div style="max-width: 220px; font-size: 12px; line-height: 1.35;" title="' . e($row->address) . '">' . e($row->address) . '</div>';
                })
                ->addColumn('action', function ($row) {
                    $viewUrl = route('employees.show', $row->employee_id) . '#Nominee_detail';
                    return '<div class="employee-action-cell">
                                <a href="' . $viewUrl . '" class="action-gear-btn" data-toggle="tooltip" title="' . __('View Nominee Details in Profile') . '" target="_blank">
                                    <i class="fa fa-eye"></i>
                                </a>
                            </div>';
                })
                ->rawColumns(['nominee_name_col', 'relation', 'dob_age', 'mobile_no', 'gov_ids', 'share', 'gratuity', 'pwbd', 'address_col', 'action'])
                ->make(true);
        }

        return view('report.nominee_details_report', compact('colleges'));
    }

    /**
     * Nominee Details Report - Dynamic Departments for selected college (no All)
     */
    public function nomineeReportGetDepartments(Request $request)
    {
        $logged_user = auth()->user();
        $query = DB::table('departments')->select('id', 'department_name');

        if (!empty($request->college_id)) {
            $query->where('college_id', $request->college_id);
        } elseif ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('college_id', explode(',', $logged_user->college_id));
        }

        $departments = $query->orderBy('department_name')->get();
        return response()->json($departments);
    }

    /**
     * Nominee Details Report - Dynamic Designations for selected college and department (no All)
     */
    public function nomineeReportGetDesignations(Request $request)
    {
        $query = DB::table('designations')
            ->join('employees', 'designations.id', '=', 'employees.designation_id')
            ->select('designations.id', 'designations.designation_name')
            ->distinct();

        if (!empty($request->college_id)) {
            $query->where('employees.college_id', $request->college_id);
        }
        if (!empty($request->department_id)) {
            $query->where('employees.department_id', $request->department_id);
        }

        $designations = $query->orderBy('designations.designation_name')->get();

        if ($designations->isEmpty()) {
            $designations = DB::table('designations')->select('id', 'designation_name')->orderBy('designation_name')->get();
        }

        return response()->json($designations);
    }

    /**
     * Nominee Details Report - Dynamic Employees for selected college, department and designation (no All)
     */
    public function nomineeReportGetEmployees(Request $request)
    {
        $logged_user = auth()->user();
        $query = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'name_prefixes.prefix_name'
            );

        if ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
        }

        if (!empty($request->college_id)) {
            $query->where('employees.college_id', $request->college_id);
        }

        if (!empty($request->department_id)) {
            $query->where('employees.department_id', $request->department_id);
        }

        if (!empty($request->designation_id)) {
            $query->where('employees.designation_id', $request->designation_id);
        }

        $employees = $query->orderBy('employees.first_name')->get();
        return response()->json($employees);
    }

    /**
     * Nominee Details Report - Get Employee Summary Info
     */
    public function nomineeReportGetEmployeeInfo(Request $request)
    {
        $employeeId = $request->employee_id;
        if (empty($employeeId)) {
            return response()->json(['error' => 'Employee ID is required'], 400);
        }

        $emp = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('users', 'employees.id', '=', 'users.id')
            ->where('employees.id', $employeeId)
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'employees.email',
                'employees.contact_no',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'users.profile_photo'
            )
            ->first();

        if (!$emp) {
            return response()->json(['error' => 'Employee not found'], 404);
        }

        $photoUrl = (!empty($emp->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $emp->profile_photo)))
            ? asset('uploads/profile_photos/' . $emp->profile_photo)
            : asset('uploads/profile_photos/avatar.jpg');

        $prefix = !empty($emp->prefix_name) ? $emp->prefix_name . ' ' : '';
        $fullName = trim($prefix . $emp->first_name . ' ' . ($emp->last_name ?? ''));

        $nominees = DB::table('employee_nominee')->where('employee_id', $employeeId)->get();
        $totalShare = $nominees->sum('nominee_share');

        return response()->json([
            'id' => $emp->id,
            'full_name' => $fullName,
            'staff_id' => $emp->staff_id,
            'photo' => $photoUrl,
            'college_name' => $emp->college_name,
            'department_name' => $emp->department_name,
            'designation_name' => $emp->designation_name,
            'email' => $emp->email,
            'contact_no' => $emp->contact_no,
            'nominees_count' => $nominees->count(),
            'total_share' => $totalShare,
            'profile_url' => route('employees.show', $emp->id) . '#Nominee_detail'
        ]);
    }

    /**
     * Celebration & Milestone Report (Birthdays, Joining / Work Anniversaries, Marriage Anniversaries)
     */
    public function celebrationReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user && $logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get(['id', 'name']);
        } else {
            $colleges = College::all(['id', 'name']);
        }

        $departments = DB::table('departments')->select('id', 'department_name')->orderBy('department_name')->get();
        $designations = DB::table('designations')->select('id', 'designation_name')->orderBy('designation_name')->get();

        $today = Carbon::today();

        if ($request->ajax()) {
            $query = DB::table('employees')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftJoin('users', 'employees.id', '=', 'users.id')
                ->select(
                    'employees.id',
                    'employees.first_name',
                    'employees.last_name',
                    'employees.full_name_hi',
                    'employees.staff_id',
                    'employees.email',
                    'employees.contact_no',
                    'employees.gender',
                    'employees.marital_status',
                    'employees.date_of_birth',
                    'employees.joining_date',
                    'employees.marriege_registration_date',
                    'employees.is_active',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',
                    'users.profile_photo',
                    'users.username'
                );

            if ($logged_user && $logged_user->role_users_id == 3) {
                $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
            }

            if (!empty($request->college_id) && $request->college_id != 0) {
                $query->where('employees.college_id', $request->college_id);
            }

            if (!empty($request->department_id) && $request->department_id != 0) {
                $query->where('employees.department_id', $request->department_id);
            }

            if (!empty($request->designation_id) && $request->designation_id != 0) {
                $query->where('employees.designation_id', $request->designation_id);
            }

            if ($request->has('status') && $request->status !== '' && $request->status !== 'all') {
                $query->where('employees.is_active', $request->status);
            } else if (!$request->has('status')) {
                $query->where('employees.is_active', 1);
            }

            $search = trim((string) $request->input('search.value', ''));
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $like = '%' . $search . '%';
                    $q->where('employees.first_name', 'like', $like)
                        ->orWhere('employees.last_name', 'like', $like)
                        ->orWhere('employees.staff_id', 'like', $like)
                        ->orWhere('employees.email', 'like', $like)
                        ->orWhere('employees.contact_no', 'like', $like)
                        ->orWhere('colleges.name', 'like', $like)
                        ->orWhere('departments.department_name', 'like', $like)
                        ->orWhere('designations.designation_name', 'like', $like)
                        ->orWhere('employees.date_of_birth', 'like', $like)
                        ->orWhere('employees.joining_date', 'like', $like)
                        ->orWhere('employees.marriege_registration_date', 'like', $like);
                });
            }

            $rawEmployees = $query->orderBy('employees.id')->get();

            $eventType = $request->input('event_type', 'all');
            $timeframe = $request->input('timeframe', 'all');

            $matchesTimeframe = function ($info) use ($timeframe, $today) {
                if (!$info) return false;
                if ($timeframe === 'all' || empty($timeframe)) return true;
                if ($timeframe === 'today') return $info['is_today'];
                if ($timeframe === 'tomorrow') return $info['days_until'] === 1;
                if ($timeframe === 'next_7_days') return $info['days_until'] >= 0 && $info['days_until'] <= 7;
                if ($timeframe === 'next_30_days') return $info['days_until'] >= 0 && $info['days_until'] <= 30;
                if ($timeframe === 'this_month') return $info['is_this_month'];
                if ($timeframe === 'next_month') {
                    $nextMonth = ($today->month % 12) + 1;
                    return $info['month'] === $nextMonth;
                }
                if (is_numeric($timeframe) && (int)$timeframe >= 1 && (int)$timeframe <= 12) {
                    return $info['month'] === (int)$timeframe;
                }
                return true;
            };

            $filteredList = collect([]);

            foreach ($rawEmployees as $emp) {
                $details = $this->calculateCelebrationDetails($emp, $today);

                $keep = false;
                if ($eventType === 'today_any') {
                    $keep = $details['is_any_today'];
                } elseif ($eventType === 'month_any') {
                    $keep = $details['is_any_this_month'];
                } elseif ($eventType === 'birthday') {
                    $keep = $details['dob_info'] && $matchesTimeframe($details['dob_info']);
                } elseif ($eventType === 'work_anniversary') {
                    $keep = $details['join_info'] && $matchesTimeframe($details['join_info']);
                } elseif ($eventType === 'wedding_anniversary') {
                    $keep = $details['marr_info'] && $matchesTimeframe($details['marr_info']);
                } else {
                    if ($timeframe === 'all' || empty($timeframe)) {
                        $keep = true;
                    } else {
                        $keep = $matchesTimeframe($details['dob_info']) ||
                                $matchesTimeframe($details['join_info']) ||
                                $matchesTimeframe($details['marr_info']);
                    }
                }

                if ($keep) {
                    $emp->celeb = $details;
                    $filteredList->push($emp);
                }
            }

            return datatables()->of($filteredList)
                ->setRowId(fn($row) => 'emp_' . $row->id)
                ->addColumn('name', function ($row) {
                    $photoUrl = (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo)))
                        ? asset('uploads/profile_photos/' . $row->profile_photo)
                        : asset('uploads/profile_photos/avatar.jpg');

                    $prefix = !empty($row->prefix_name) ? e($row->prefix_name) . ' ' : '';
                    $fullName = e(trim($prefix . $row->first_name . ' ' . ($row->last_name ?? '')));
                    $staffId = !empty($row->staff_id) ? e($row->staff_id) : (!empty($row->username) ? e($row->username) : '—');
                    $contact = !empty($row->contact_no) ? e($row->contact_no) : (!empty($row->email) ? e($row->email) : '');

                    return '<div class="d-flex align-items-center" style="gap: 11px;">
                                <div class="position-relative">
                                    <img src="' . $photoUrl . '" class="rounded-circle" style="width: 42px; height: 42px; object-fit: cover; border: 2.5px solid #DDD6FE; box-shadow: 0 3px 8px rgba(124, 58, 237, 0.2);" alt="' . $fullName . '" onerror="this.src=\'' . asset('uploads/profile_photos/avatar.jpg') . '\'">
                                    ' . ($row->celeb['is_any_today'] ? '<span class="status-indicator-dot pulse" title="' . __('Celebrating Today!') . '"></span>' : '') . '
                                </div>
                                <div style="line-height: 1.3;">
                                    <div class="font-weight-bold text-dark emp-name-title" style="font-size: 13.5px;">' . $fullName . '</div>
                                    <div class="text-muted" style="font-size: 11.5px; margin-top: 2px;">
                                        <span class="badge badge-light-primary text-primary font-weight-bold" style="background: #EDE9FE; color: #6D28D9; border-radius: 4px; padding: 1px 6px;">' . $staffId . '</span>
                                        ' . ($contact ? ' • <span style="color: #64748B;">' . $contact . '</span>' : '') . '
                                    </div>
                                </div>
                            </div>';
                })
                ->addColumn('institute', function ($row) {
                    $college = !empty($row->college_name) ? e($row->college_name) : '—';
                    $department = !empty($row->department_name) ? e($row->department_name) : '—';
                    $designation = !empty($row->designation_name) ? e($row->designation_name) : '—';

                    return '<div style="line-height: 1.35;">
                                <div class="font-weight-bold text-dark" style="font-size: 12.5px;"><i class="fa fa-university mr-1" style="color: #7C3AED; font-size: 11px;"></i>' . $college . '</div>
                                <div class="text-muted" style="font-size: 11.5px; margin-top: 2px;">
                                    <span style="color: #475569;">' . $department . '</span>
                                    <span class="text-secondary"> • <strong style="color: #7C3AED;">' . $designation . '</strong></span>
                                </div>
                            </div>';
                })
                ->addColumn('birthday', function ($row) {
                    $celeb = $row->celeb;
                    if (!$celeb['dob_info'] || !$celeb['dob']) {
                        return '<span class="text-muted" style="font-size: 12px;">—</span>';
                    }

                    $dateFormatted = $celeb['dob']->format('d M Y');
                    $age = $celeb['age'];
                    $info = $celeb['dob_info'];

                    if ($info['is_today']) {
                        $badge = '<span class="celeb-pill-badge badge-bday-today pulse"><i class="fa fa-birthday-cake mr-1"></i>' . __('TODAY!') . ($age ? ' (' . $age . ' Yrs)' : '') . '</span>';
                    } elseif ($info['days_until'] === 1) {
                        $badge = '<span class="celeb-pill-badge badge-bday-soon"><i class="fa fa-clock-o mr-1"></i>' . __('Tomorrow') . '</span>';
                    } elseif ($info['days_until'] <= 7) {
                        $badge = '<span class="celeb-pill-badge badge-bday-soon"><i class="fa fa-clock-o mr-1"></i>In ' . $info['days_until'] . ' Days</span>';
                    } elseif ($info['is_this_month']) {
                        $badge = '<span class="celeb-pill-badge badge-bday-month"><i class="fa fa-calendar mr-1"></i>This Month</span>';
                    } else {
                        $badge = '<span class="celeb-subtext">' . $info['next_date']->format('d M') . '</span>';
                    }

                    return '<div class="celeb-cell-box">
                                <div class="d-flex align-items-center" style="gap: 5px;">
                                    <i class="fa fa-birthday-cake" style="color: #8B5CF6; font-size: 13px;"></i>
                                    <strong style="color: #1E293B; font-size: 13px;">' . $dateFormatted . '</strong>
                                </div>
                                <div class="mt-1 d-flex align-items-center flex-wrap" style="gap: 5px;">
                                    ' . ($age ? '<span class="badge badge-light-violet" style="background: #F3E8FF; color: #7C3AED; font-weight: 700; font-size: 11px; padding: 1px 6px; border-radius: 4px;">' . $age . ' Yrs</span>' : '') . '
                                    ' . $badge . '
                                </div>
                            </div>';
                })
                ->addColumn('joining_date', function ($row) {
                    $celeb = $row->celeb;
                    if (!$celeb['join_info'] || !$celeb['join']) {
                        return '<span class="text-muted" style="font-size: 12px;">—</span>';
                    }

                    $dateFormatted = $celeb['join']->format('d M Y');
                    $years = $celeb['service_years'];
                    $info = $celeb['join_info'];

                    if ($info['is_today']) {
                        $badge = '<span class="celeb-pill-badge badge-work-today pulse"><i class="fa fa-star mr-1"></i>' . __('TODAY!') . ($years > 0 ? ' (' . \App\Services\CelebrationService::ordinal($years) . ')' : '') . '</span>';
                    } elseif ($info['days_until'] === 1) {
                        $badge = '<span class="celeb-pill-badge badge-work-soon"><i class="fa fa-clock-o mr-1"></i>' . __('Tomorrow') . '</span>';
                    } elseif ($info['days_until'] <= 7) {
                        $badge = '<span class="celeb-pill-badge badge-work-soon"><i class="fa fa-clock-o mr-1"></i>In ' . $info['days_until'] . ' Days</span>';
                    } elseif ($info['is_this_month']) {
                        $badge = '<span class="celeb-pill-badge badge-work-month"><i class="fa fa-calendar mr-1"></i>This Month</span>';
                    } else {
                        $badge = '<span class="celeb-subtext">' . $info['next_date']->format('d M') . '</span>';
                    }

                    return '<div class="celeb-cell-box">
                                <div class="d-flex align-items-center" style="gap: 5px;">
                                    <i class="fa fa-briefcase" style="color: #D97706; font-size: 13px;"></i>
                                    <strong style="color: #1E293B; font-size: 13px;">' . $dateFormatted . '</strong>
                                </div>
                                <div class="mt-1 d-flex align-items-center flex-wrap" style="gap: 5px;">
                                    <span class="badge badge-light-amber" style="background: #FEF3C7; color: #B45309; font-weight: 700; font-size: 11px; padding: 1px 6px; border-radius: 4px;">' . $years . ' Yrs Service</span>
                                    ' . $badge . '
                                </div>
                            </div>';
                })
                ->addColumn('anniversary', function ($row) {
                    $celeb = $row->celeb;
                    if (!$celeb['marr_info'] || !$celeb['marr']) {
                        $status = !empty($row->marital_status) ? ucfirst($row->marital_status) : 'Not specified';
                        return '<div style="line-height: 1.25;">
                                    <span class="badge badge-light text-muted" style="background: #F1F5F9; color: #64748B; font-size: 11px; padding: 2px 7px; border: 1px dashed #CBD5E1; border-radius: 4px;">' . e($status) . '</span>
                                </div>';
                    }

                    $dateFormatted = $celeb['marr']->format('d M Y');
                    $years = $celeb['marriage_years'];
                    $info = $celeb['marr_info'];

                    if ($info['is_today']) {
                        $badge = '<span class="celeb-pill-badge badge-marr-today pulse"><i class="fa fa-heart mr-1"></i>' . __('TODAY!') . ($years > 0 ? ' (' . $years . ' Yrs)' : '') . '</span>';
                    } elseif ($info['days_until'] === 1) {
                        $badge = '<span class="celeb-pill-badge badge-marr-soon"><i class="fa fa-clock-o mr-1"></i>' . __('Tomorrow') . '</span>';
                    } elseif ($info['days_until'] <= 7) {
                        $badge = '<span class="celeb-pill-badge badge-marr-soon"><i class="fa fa-clock-o mr-1"></i>In ' . $info['days_until'] . ' Days</span>';
                    } elseif ($info['is_this_month']) {
                        $badge = '<span class="celeb-pill-badge badge-marr-month"><i class="fa fa-calendar mr-1"></i>This Month</span>';
                    } else {
                        $badge = '<span class="celeb-subtext">' . $info['next_date']->format('d M') . '</span>';
                    }

                    return '<div class="celeb-cell-box">
                                <div class="d-flex align-items-center" style="gap: 5px;">
                                    <i class="fa fa-heart" style="color: #E11D48; font-size: 13px;"></i>
                                    <strong style="color: #1E293B; font-size: 13px;">' . $dateFormatted . '</strong>
                                </div>
                                <div class="mt-1 d-flex align-items-center flex-wrap" style="gap: 5px;">
                                    ' . ($years > 0 ? '<span class="badge badge-light-rose" style="background: #FFE4E6; color: #E11D48; font-weight: 700; font-size: 11px; padding: 1px 6px; border-radius: 4px;">' . $years . ' Yrs Married</span>' : '<span class="badge badge-light-rose" style="background: #FFE4E6; color: #E11D48; font-weight: 700; font-size: 11px; padding: 1px 6px; border-radius: 4px;">Married</span>') . '
                                    ' . $badge . '
                                </div>
                            </div>';
                })
                ->addColumn('today_celebration', function ($row) {
                    $celeb = $row->celeb;
                    $badges = [];

                    if ($celeb['dob_info'] && $celeb['dob_info']['is_today']) {
                        $ageText = $celeb['age'] ? " ({$celeb['age']}th)" : "";
                        $badges[] = '<span class="badge-celeb-flag flag-bday pulse"><i class="fa fa-birthday-cake mr-1"></i>Birthday Today!' . $ageText . '</span>';
                    }
                    if ($celeb['join_info'] && $celeb['join_info']['is_today']) {
                        $ordinal = \App\Services\CelebrationService::ordinal($celeb['service_years']);
                        $badges[] = '<span class="badge-celeb-flag flag-work pulse"><i class="fa fa-star mr-1"></i>Work Milestone! (' . $ordinal . ')</span>';
                    }
                    if ($celeb['marr_info'] && $celeb['marr_info']['is_today']) {
                        $badges[] = '<span class="badge-celeb-flag flag-marr pulse"><i class="fa fa-heart mr-1"></i>Wedding Anniversary!</span>';
                    }

                    if (!empty($badges)) {
                        return '<div class="d-flex flex-column" style="gap: 4px;">' . implode('', $badges) . '</div>';
                    }

                    // Otherwise find closest upcoming event
                    $upcoming = [];
                    if ($celeb['dob_info'] && $celeb['dob_info']['days_until'] <= 30) {
                        $upcoming[] = ['days' => $celeb['dob_info']['days_until'], 'text' => 'Birthday in ' . $celeb['dob_info']['days_until'] . 'd', 'color' => '#8B5CF6'];
                    }
                    if ($celeb['join_info'] && $celeb['join_info']['days_until'] <= 30) {
                        $upcoming[] = ['days' => $celeb['join_info']['days_until'], 'text' => 'Work Anniv in ' . $celeb['join_info']['days_until'] . 'd', 'color' => '#D97706'];
                    }
                    if ($celeb['marr_info'] && $celeb['marr_info']['days_until'] <= 30) {
                        $upcoming[] = ['days' => $celeb['marr_info']['days_until'], 'text' => 'Wedding Anniv in ' . $celeb['marr_info']['days_until'] . 'd', 'color' => '#E11D48'];
                    }

                    if (!empty($upcoming)) {
                        usort($upcoming, fn($a, $b) => $a['days'] <=> $b['days']);
                        $first = $upcoming[0];
                        return '<span class="badge badge-light font-weight-bold" style="background: #F8FAFC; color: ' . $first['color'] . '; border: 1px solid #E2E8F0; font-size: 11px; padding: 3px 8px; border-radius: 6px;"><i class="fa fa-clock-o mr-1"></i>' . $first['text'] . '</span>';
                    }

                    return '<span class="text-muted" style="font-size: 11.5px;">—</span>';
                })
                ->addColumn('action', function ($row) {
                    $viewUrl = route('employees.show', $row->id);
                    $prefix = !empty($row->prefix_name) ? e($row->prefix_name) . ' ' : '';
                    $empName = htmlspecialchars(trim($prefix . $row->first_name . ' ' . ($row->last_name ?? '')), ENT_QUOTES);
                    $deptName = htmlspecialchars($row->department_name ?? '', ENT_QUOTES);
                    $desigName = htmlspecialchars($row->designation_name ?? '', ENT_QUOTES);
                    $photoUrl = (!empty($row->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $row->profile_photo)))
                        ? asset('uploads/profile_photos/' . $row->profile_photo)
                        : asset('uploads/profile_photos/avatar.jpg');

                    $celeb = $row->celeb;
                    $dobFormatted = $celeb['dob'] ? $celeb['dob']->format('d M Y') : '';
                    $joinFormatted = $celeb['join'] ? $celeb['join']->format('d M Y') : '';
                    $marrFormatted = $celeb['marr'] ? $celeb['marr']->format('d M Y') : '';

                    return '<div class="employee-action-cell" style="display: flex; gap: 6px; justify-content: center;">
                                <a href="' . $viewUrl . '" class="action-gear-btn" data-toggle="tooltip" title="' . __('View Employee Profile') . '" target="_blank">
                                    <i class="fa fa-eye"></i>
                                </a>
                                <button type="button" class="action-gear-btn btn-wish-preview"
                                    data-toggle="tooltip"
                                    title="' . __('Celebration Card & Greetings') . '"
                                    data-id="' . $row->id . '"
                                    data-name="' . $empName . '"
                                    data-dept="' . $deptName . '"
                                    data-desig="' . $desigName . '"
                                    data-photo="' . $photoUrl . '"
                                    data-dob="' . $dobFormatted . '"
                                    data-age="' . ($celeb['age'] ?? '') . '"
                                    data-join="' . $joinFormatted . '"
                                    data-service="' . ($celeb['service_years'] ?? '') . '"
                                    data-marr="' . $marrFormatted . '"
                                    data-married="' . ($celeb['marriage_years'] ?? '') . '"
                                    data-is-today="' . ($celeb['is_any_today'] ? '1' : '0') . '"
                                    style="background: #F3E8FF; color: #7C3AED; border-color: #DDD6FE;">
                                    <i class="fa fa-gift"></i>
                                </button>
                            </div>';
                })
                ->rawColumns(['name', 'institute', 'birthday', 'joining_date', 'anniversary', 'today_celebration', 'action'])
                ->make(true);
        }

        // Summary Metric Calculations
        $activeEmployees = DB::table('employees')->where('is_active', 1)->select('id', 'date_of_birth', 'joining_date', 'marriege_registration_date')->get();

        $totalCount = $activeEmployees->count();
        $todayCelebCount = 0;
        $todayBdayCount = 0;
        $todayWorkCount = 0;
        $todayMarrCount = 0;
        $monthBdayCount = 0;
        $monthWorkCount = 0;
        $monthMarrCount = 0;

        foreach ($activeEmployees as $emp) {
            $dob = \App\Services\CelebrationService::parseFlexibleDate($emp->date_of_birth);
            $join = \App\Services\CelebrationService::parseFlexibleDate($emp->joining_date);
            $marr = \App\Services\CelebrationService::parseFlexibleDate($emp->marriege_registration_date);

            $isDobToday = \App\Services\CelebrationService::isTodayEvent($dob, $today);
            $isJoinToday = \App\Services\CelebrationService::isTodayEvent($join, $today);
            $isMarrToday = \App\Services\CelebrationService::isTodayEvent($marr, $today);

            if ($isDobToday) $todayBdayCount++;
            if ($isJoinToday) $todayWorkCount++;
            if ($isMarrToday) $todayMarrCount++;
            if ($isDobToday || $isJoinToday || $isMarrToday) $todayCelebCount++;

            if ($dob && $dob->month === $today->month) $monthBdayCount++;
            if ($join && $join->month === $today->month) $monthWorkCount++;
            if ($marr && $marr->month === $today->month) $monthMarrCount++;
        }

        $summaryMetrics = [
            'total_employees' => $totalCount,
            'today_celebrations' => $todayCelebCount,
            'today_birthdays' => $todayBdayCount,
            'today_work_anniversaries' => $todayWorkCount,
            'today_wedding_anniversaries' => $todayMarrCount,
            'month_birthdays' => $monthBdayCount,
            'month_work_anniversaries' => $monthWorkCount,
            'month_wedding_anniversaries' => $monthMarrCount,
            'current_month_name' => $today->format('F'),
            'today_date_str' => $today->format('d M Y'),
        ];

        return view('report.celebration_report', compact('colleges', 'departments', 'designations', 'summaryMetrics'));
    }

    /**
     * Compute parsed date, next occurrence, and milestone info for employee celebrations
     */
    protected function calculateCelebrationDetails($row, $today)
    {
        $dob = \App\Services\CelebrationService::parseFlexibleDate($row->date_of_birth);
        $join = \App\Services\CelebrationService::parseFlexibleDate($row->joining_date);
        $marr = \App\Services\CelebrationService::parseFlexibleDate($row->marriege_registration_date);

        $calcNext = function (?Carbon $d) use ($today) {
            if (!$d) return null;
            $m = $d->month;
            $day = $d->day;
            if ($m == 2 && $day == 29 && !$today->isLeapYear()) {
                $day = 28;
            }
            try {
                $evThisYear = Carbon::create($today->year, $m, $day, 0, 0, 0);
            } catch (\Throwable $e) {
                return null;
            }
            $isToday = ($today->month === $m && $today->day === $day);
            if ($isToday) {
                $nextDate = $evThisYear;
                $daysUntil = 0;
            } elseif ($evThisYear->lt($today)) {
                $nextYear = $today->year + 1;
                $nextDay = $day;
                if ($m == 2 && $day == 29 && !(Carbon::create($nextYear, 1, 1)->isLeapYear())) {
                    $nextDay = 28;
                }
                $nextDate = Carbon::create($nextYear, $m, $nextDay, 0, 0, 0);
                $daysUntil = (int) $today->diffInDays($nextDate, false);
            } else {
                $nextDate = $evThisYear;
                $daysUntil = (int) $today->diffInDays($nextDate, false);
            }

            return [
                'is_today' => $isToday,
                'is_this_month' => ($today->month === $m),
                'days_until' => $daysUntil,
                'next_date' => $nextDate,
                'month' => $m,
                'day' => $day,
                'year' => $d->year,
            ];
        };

        $dobInfo = $calcNext($dob);
        $joinInfo = $calcNext($join);
        $marrInfo = $calcNext($marr);

        $age = $dob ? ($today->year - $dob->year) : null;
        $serviceYears = $join ? max(0, $today->year - $join->year) : 0;
        $marriageYears = $marr ? max(0, $today->year - $marr->year) : 0;

        $isAnyToday = ($dobInfo && $dobInfo['is_today']) ||
                      ($joinInfo && $joinInfo['is_today']) ||
                      ($marrInfo && $marrInfo['is_today']);

        $isAnyThisMonth = ($dobInfo && $dobInfo['is_this_month']) ||
                          ($joinInfo && $joinInfo['is_this_month']) ||
                          ($marrInfo && $marrInfo['is_this_month']);

        return [
            'dob' => $dob,
            'dob_info' => $dobInfo,
            'age' => $age,
            'join' => $join,
            'join_info' => $joinInfo,
            'service_years' => $serviceYears,
            'marr' => $marr,
            'marr_info' => $marrInfo,
            'marriage_years' => $marriageYears,
            'is_any_today' => $isAnyToday,
            'is_any_this_month' => $isAnyThisMonth,
        ];
    }

    /**
     * Export Celebration Report to Excel (.xlsx)
     */
    public function celebrationReportExport(Request $request)
    {
        $logged_user = auth()->user();
        $today = Carbon::today();

        $query = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('users', 'employees.id', '=', 'users.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'employees.staff_id',
                'employees.email',
                'employees.contact_no',
                'employees.gender',
                'employees.marital_status',
                'employees.date_of_birth',
                'employees.joining_date',
                'employees.marriege_registration_date',
                'employees.is_active',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'users.username'
            );

        if ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('employees.college_id', explode(',', $logged_user->college_id));
        }

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('employees.college_id', $request->college_id);
        }

        if (!empty($request->department_id) && $request->department_id != 0) {
            $query->where('employees.department_id', $request->department_id);
        }

        if (!empty($request->designation_id) && $request->designation_id != 0) {
            $query->where('employees.designation_id', $request->designation_id);
        }

        if ($request->has('status') && $request->status !== '' && $request->status !== 'all') {
            $query->where('employees.is_active', $request->status);
        } else if (!$request->has('status')) {
            $query->where('employees.is_active', 1);
        }

        $search = trim((string) $request->input('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $like = '%' . $search . '%';
                $q->where('employees.first_name', 'like', $like)
                    ->orWhere('employees.last_name', 'like', $like)
                    ->orWhere('employees.staff_id', 'like', $like)
                    ->orWhere('employees.email', 'like', $like)
                    ->orWhere('employees.contact_no', 'like', $like)
                    ->orWhere('colleges.name', 'like', $like)
                    ->orWhere('departments.department_name', 'like', $like)
                    ->orWhere('designations.designation_name', 'like', $like)
                    ->orWhere('employees.date_of_birth', 'like', $like)
                    ->orWhere('employees.joining_date', 'like', $like)
                    ->orWhere('employees.marriege_registration_date', 'like', $like);
            });
        }

        $rawEmployees = $query->orderBy('employees.id')->get();

        $eventType = $request->input('event_type', 'all');
        $timeframe = $request->input('timeframe', 'all');

        $matchesTimeframe = function ($info) use ($timeframe, $today) {
            if (!$info) return false;
            if ($timeframe === 'all' || empty($timeframe)) return true;
            if ($timeframe === 'today') return $info['is_today'];
            if ($timeframe === 'tomorrow') return $info['days_until'] === 1;
            if ($timeframe === 'next_7_days') return $info['days_until'] >= 0 && $info['days_until'] <= 7;
            if ($timeframe === 'next_30_days') return $info['days_until'] >= 0 && $info['days_until'] <= 30;
            if ($timeframe === 'this_month') return $info['is_this_month'];
            if ($timeframe === 'next_month') {
                $nextMonth = ($today->month % 12) + 1;
                return $info['month'] === $nextMonth;
            }
            if (is_numeric($timeframe) && (int)$timeframe >= 1 && (int)$timeframe <= 12) {
                return $info['month'] === (int)$timeframe;
            }
            return true;
        };

        $rows = [];
        $srNo = 1;

        foreach ($rawEmployees as $emp) {
            $details = $this->calculateCelebrationDetails($emp, $today);

            $keep = false;
            if ($eventType === 'today_any') {
                $keep = $details['is_any_today'];
            } elseif ($eventType === 'month_any') {
                $keep = $details['is_any_this_month'];
            } elseif ($eventType === 'birthday') {
                $keep = $details['dob_info'] && $matchesTimeframe($details['dob_info']);
            } elseif ($eventType === 'work_anniversary') {
                $keep = $details['join_info'] && $matchesTimeframe($details['join_info']);
            } elseif ($eventType === 'wedding_anniversary') {
                $keep = $details['marr_info'] && $matchesTimeframe($details['marr_info']);
            } else {
                if ($timeframe === 'all' || empty($timeframe)) {
                    $keep = true;
                } else {
                    $keep = $matchesTimeframe($details['dob_info']) ||
                            $matchesTimeframe($details['join_info']) ||
                            $matchesTimeframe($details['marr_info']);
                }
            }

            if (!$keep) continue;

            $prefix = !empty($emp->prefix_name) ? $emp->prefix_name . ' ' : '';
            $fullName = trim($prefix . $emp->first_name . ' ' . ($emp->last_name ?? ''));

            // Status strings
            $dobStr = $details['dob'] ? $details['dob']->format('d/m/Y') : '—';
            $nextDobStr = ($details['dob_info'] && $details['dob_info']['next_date']) ? $details['dob_info']['next_date']->format('d/m/Y') : '—';

            $joinStr = $details['join'] ? $details['join']->format('d/m/Y') : '—';
            $nextJoinStr = ($details['join_info'] && $details['join_info']['next_date']) ? $details['join_info']['next_date']->format('d/m/Y') : '—';

            $marrStr = $details['marr'] ? $details['marr']->format('d/m/Y') : '—';
            $nextMarrStr = ($details['marr_info'] && $details['marr_info']['next_date']) ? $details['marr_info']['next_date']->format('d/m/Y') : '—';

            $todayEvents = [];
            if ($details['dob_info'] && $details['dob_info']['is_today']) $todayEvents[] = 'Birthday Today';
            if ($details['join_info'] && $details['join_info']['is_today']) $todayEvents[] = 'Work Anniversary Today';
            if ($details['marr_info'] && $details['marr_info']['is_today']) $todayEvents[] = 'Wedding Anniversary Today';
            $todayStatus = !empty($todayEvents) ? implode(', ', $todayEvents) : 'None';

            $rows[] = [
                $srNo++,
                $emp->staff_id ?: ($emp->username ?: '—'),
                $fullName,
                $emp->college_name ?? '—',
                $emp->department_name ?? '—',
                $emp->designation_name ?? '—',
                $emp->contact_no ?? '—',
                $emp->email ?? '—',
                $emp->gender ?? '—',
                !empty($emp->marital_status) ? ucfirst($emp->marital_status) : '—',
                $dobStr,
                $details['age'] !== null ? $details['age'] : '—',
                $nextDobStr,
                $joinStr,
                $details['service_years'] . ' Yrs',
                $nextJoinStr,
                $marrStr,
                $details['marr'] ? ($details['marriage_years'] . ' Yrs') : '—',
                $nextMarrStr,
                $todayStatus,
                $emp->is_active ? 'Active' : 'Inactive'
            ];
        }

        $headers = [
            'Sr. No.',
            'Staff ID',
            'Employee Name',
            'College / Campus',
            'Department',
            'Designation',
            'Contact No',
            'Email',
            'Gender',
            'Marital Status',
            'Birthday (DOB)',
            'Age',
            'Next Birthday',
            'Joining Date',
            'Service Completed',
            'Next Work Anniversary',
            'Marriage Anniversary Date',
            'Years Married',
            'Next Marriage Anniversary',
            'Today Celebration Status',
            'Status'
        ];

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Celebration Report');

        // Header row
        $sheet->fromArray($headers, null, 'A1');

        if (!empty($rows)) {
            $sheet->fromArray($rows, null, 'A2');
        }

        $colCount = count($headers);
        $lastCol = Coordinate::stringFromColumnIndex($colCount);

        // Styling
        $headerStyle = $sheet->getStyle('A1:' . $lastCol . '1');
        $headerStyle->getFont()->setBold(true);
        $headerStyle->getFont()->setColor(new Color(Color::COLOR_WHITE));
        $headerStyle->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setARGB('FF7C3AED'); // UUHF HRMS Royal Purple

        for ($i = 1; $i <= $colCount; $i++) {
            $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($i))->setAutoSize(true);
        }

        $sheet->freezePane('A2');

        $fileName = 'celebration_report_' . date('Y-m-d_His') . '.xlsx';

        header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        header('Content-Disposition: attachment; filename="' . $fileName . '"');
        header('Cache-Control: max-age=0');

        $writer = new Xlsx($spreadsheet);
        $writer->save('php://output');
        exit;
    }

    /**
     * Celebration Report - Dynamic Departments for selected college
     */
    public function celebrationReportGetDepartments(Request $request)
    {
        $logged_user = auth()->user();
        $query = DB::table('departments')->select('id', 'department_name');

        if (!empty($request->college_id) && $request->college_id != 0) {
            $query->where('college_id', $request->college_id);
        } elseif ($logged_user && $logged_user->role_users_id == 3) {
            $query->whereIn('college_id', explode(',', $logged_user->college_id));
        }

        $departments = $query->orderBy('department_name')->get();
        return response()->json($departments);
    }

    /**
     * Celebration Report - Dynamic Designations
     */
    public function celebrationReportGetDesignations(Request $request)
    {
        $query = DB::table('designations')->select('id', 'designation_name');
        if (!empty($request->department_id) && $request->department_id != 0) {
            $query->where('department_id', $request->department_id);
        }
        $designations = $query->orderBy('designation_name')->get();
        return response()->json($designations);
    }

    /**
     * Parse date/month-year string into 'F Y' (e.g., 'May 2026')
     */
    protected function parseMonthYearFilter($val, $default = null)
    {
        if (empty($val) || trim($val) === '') {
            return $default;
        }
        $val = trim($val);

        if (class_exists(\App\Services\CelebrationService::class)) {
            $parsed = \App\Services\CelebrationService::parseFlexibleDate($val);
            if ($parsed) {
                return $parsed->format('F Y');
            }
        }

        $formats = ['F Y', 'F-Y', 'M-Y', 'M Y', 'm-Y', 'm/Y', 'Y-m', 'Y/m', 'd/m/Y', 'd-m-Y', 'Y-m-d'];
        foreach ($formats as $fmt) {
            try {
                $p = \Carbon\Carbon::createFromFormat($fmt, $val);
                if ($p) {
                    return $p->format('F Y');
                }
            } catch (\Throwable $e) {}
        }

        try {
            $p = \Carbon\Carbon::parse('1 ' . $val);
            if ($p) {
                return $p->format('F Y');
            }
        } catch (\Throwable $e) {}

        try {
            $p = \Carbon\Carbon::parse($val);
            if ($p) {
                return $p->format('F Y');
            }
        } catch (\Throwable $e) {}

        return $default;
    }

    /**
     * Establishment Report: Employee HOD Report
     * Shows each employee, their department information, and their assigned Head of Department (HOD)
     * including HOD contact phone and email.
     */
    public function employeeHodReport(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 3) {
            $collegeIds = array_filter(explode(',', (string) $logged_user->college_id));
            $colleges = College::whereIn('id', $collegeIds)->orderBy('name', 'asc')->get();
            $departments = department::whereIn('college_id', $collegeIds)->orderBy('department_name', 'asc')->get();
            $employees = Employee::with(['namePrefix', 'designation', 'department'])
                ->where('is_active', 1)
                ->whereIn('college_id', $collegeIds)
                ->orderBy('first_name', 'asc')
                ->get();
        } else {
            $colleges = College::where('status', 'Active')->orWhereNull('status')->orderBy('name', 'asc')->get();
            $departments = department::orderBy('department_name', 'asc')->get();
            $employees = Employee::with(['namePrefix', 'designation', 'department'])
                ->where('is_active', 1)
                ->orderBy('first_name', 'asc')
                ->get();
        }

        if ($request->ajax()) {
            $query = Employee::with([
                'namePrefix:id,prefix_name',
                'college:id,name',
                'department:id,department_name,department_head',
                'designation:id,designation_name',
            ])->where('is_active', 1);

            if ($logged_user->role_users_id == 3) {
                $query->whereIn('college_id', array_filter(explode(',', (string) $logged_user->college_id)));
            }

            if ($request->filled('college_id')) {
                $query->where('college_id', $request->college_id);
            }

            if ($request->filled('department_id')) {
                $query->where('department_id', $request->department_id);
            }

            if ($request->filled('employee_id')) {
                $query->where('id', $request->employee_id);
            }

            $records = $query->orderBy('first_name', 'asc')->get();

            // Map department_id => active HOD employee_id from department_heads table
            $deptHeadsMap = [];
            if (DB::getSchemaBuilder()->hasTable('department_heads')) {
                $deptHeadsMap = DB::table('department_heads')
                    ->where('status', 1)
                    ->pluck('department_head', 'department_id')
                    ->toArray();
            }

            $hodIds = collect($deptHeadsMap)
                ->merge($records->pluck('department.department_head'))
                ->filter()
                ->unique()
                ->values()
                ->all();

            $hodEmployees = Employee::with(['namePrefix:id,prefix_name', 'designation:id,designation_name'])
                ->whereIn('id', $hodIds)
                ->get()
                ->keyBy('id');

            return datatables()->of($records)
                ->setRowId(function ($row) {
                    return $row->id;
                })
                ->addColumn('staff_id', function ($row) {
                    $idStr = $row->staff_id ?: ('ID:' . $row->id);
                    return '<span class="badge font-weight-bold" style="background:#F5F3FF; color:#6D28D9; border:1px solid #DDD6FE; padding:6px 10px; border-radius:6px; font-size:12px;">' . e($idStr) . '</span>';
                })
                ->addColumn('employee_info', function ($row) {
                    $prefix = $row->namePrefix->prefix_name ?? '';
                    $fullName = trim($prefix . ' ' . $row->first_name . ' ' . $row->last_name);
                    if ($fullName === '') {
                        $fullName = $row->full_name ?? 'N/A';
                    }
                    $desig = $row->designation->designation_name ?? '';
                    $html = '<div class="font-weight-bold" style="color:#1E1B4B; font-size:0.95rem;"><i class="fa fa-user mr-1" style="color:#7C3AED;"></i>' . e($fullName) . '</div>';
                    if ($desig !== '') {
                        $html .= '<small class="d-block mt-1 font-weight-normal" style="color:#64748B; font-size:12px;"><i class="fa fa-briefcase mr-1" style="color:#8B5CF6;"></i>' . e($desig) . '</small>';
                    }
                    return $html;
                })
                ->addColumn('department_info', function ($row) {
                    $deptName = $row->department->department_name ?? 'N/A';
                    $collegeName = $row->college->name ?? '';
                    $html = '<div class="font-weight-bold" style="color:#1E293B; font-size:0.92rem;"><i class="fa fa-sitemap mr-1" style="color:#7C3AED;"></i>' . e($deptName) . '</div>';
                    if ($collegeName !== '') {
                        $html .= '<small class="d-block mt-1 font-weight-normal" style="color:#64748B; font-size:12px;"><i class="fa fa-university mr-1" style="color:#F59E0B;"></i>' . e($collegeName) . '</small>';
                    }
                    return $html;
                })
                ->addColumn('hod_info', function ($row) use ($deptHeadsMap, $hodEmployees) {
                    $deptId = $row->department_id;
                    $hodId = $deptHeadsMap[$deptId] ?? ($row->department->department_head ?? null);
                    $hod = $hodId ? $hodEmployees->get((int)$hodId) : null;

                    if (!$hod) {
                        return '<span class="badge badge-pill px-2.5 py-1" style="background:#FEE2E2; color:#DC2626; border:1px solid #FCA5A5; font-size:0.78rem; font-weight:700;"><i class="fa fa-exclamation-circle mr-1"></i>' . __('Not Assigned') . '</span>';
                    }

                    $hodPrefix = $hod->namePrefix->prefix_name ?? '';
                    $hodName = trim($hodPrefix . ' ' . $hod->first_name . ' ' . $hod->last_name);
                    if ($hodName === '') {
                        $hodName = $hod->full_name ?? 'N/A';
                    }
                    $hodStaffId = $hod->staff_id ? ' (' . $hod->staff_id . ')' : '';
                    $hodDesig = $hod->designation->designation_name ?? '';
                    $isSelf = ((int)$hod->id === (int)$row->id);

                    $html = '<div class="font-weight-bold" style="color:#047857; font-size:0.95rem;"><i class="fa fa-user-secret mr-1" style="color:#059669;"></i>' . e($hodName) . '<span style="color:#64748B; font-weight:500; font-size:12px;">' . e($hodStaffId) . '</span>';
                    if ($isSelf) {
                        $html .= ' <span class="badge ml-1" style="background:#EDE9FE; color:#6D28D9; border:1px solid #DDD6FE; font-size:10px; font-weight:700;">HOD</span>';
                    }
                    $html .= '</div>';
                    if ($hodDesig !== '') {
                        $html .= '<div class="mt-0.5" style="font-size:12px; color:#64748B;"><i class="fa fa-briefcase mr-1" style="color:#94a3b8;"></i>' . e($hodDesig) . '</div>';
                    }

                    // HOD Phone / Mobile number
                    $contactNo = $hod->contact_no ?: ($hod->mobile ?: ($hod->phone ?: ''));
                    if (!empty($contactNo)) {
                        $html .= '<div class="mt-1" style="font-size:12px;">';
                        $html .= '<i class="fa fa-phone mr-1" style="color:#0284c7;"></i><a href="tel:' . e($contactNo) . '" style="color:#0284c7; font-weight:600; text-decoration:none;">' . e($contactNo) . '</a>';
                        $html .= '</div>';
                    }

                    // HOD Email address
                    if (!empty($hod->email)) {
                        $html .= '<div class="mt-0.5" style="font-size:12px;">';
                        $html .= '<i class="fa fa-envelope mr-1" style="color:#7C3AED;"></i><a href="mailto:' . e($hod->email) . '" style="color:#7C3AED; font-weight:600; text-decoration:none;">' . e($hod->email) . '</a>';
                        $html .= '</div>';
                    }

                    return $html;
                })
                ->rawColumns(['staff_id', 'employee_info', 'department_info', 'hod_info'])
                ->make(true);
        }

        $isDataTableExist = true;
        return view('report.employee_hod_report', compact('colleges', 'departments', 'employees', 'isDataTableExist'));
    }
}

