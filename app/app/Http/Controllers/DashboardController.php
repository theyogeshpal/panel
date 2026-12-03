<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\AnnouncementType;
use App\Models\Attendance;
use App\Models\GeneralSetting;
use App\Models\Client;
use App\Models\company;
use App\Models\College;
use App\Models\DocumentType;
use App\Models\Employee;
use App\Models\EmployeeProject;
use App\Models\EmployeeTask;
use App\Models\EmployeeTicket;
use App\Models\EmployeeWorkExperience;
use App\Models\FinanceDeposit;
use App\Models\FinanceExpense;
use App\Models\Holiday;
use App\Http\traits\AutoUpdateTrait;
use App\Http\traits\CalendarableModelTrait;
use App\Http\traits\ShiftTimingOnDay;
use App\Models\Invoice;
use App\Models\IpSetting;
use App\Models\leave;
use App\Models\LeaveType;
use App\Models\Payslip;
use App\Models\Project;
use App\Models\QualificationEducationLevel;
use App\Models\QualificationLanguage;
use App\Models\QualificationSkill;
use App\Models\SalaryBasic;
use App\Models\status;
use App\Models\SupportTicket;
use App\Models\Trainer;
use App\Models\TrainingType;
use App\Models\TravelType;
use App\Models\department;
use App\Models\designation;
use App\Models\EmployeeLeaveTypeDetail;
use App\Models\EmployeeLeaveHistory;
use App\Models\GradePay;
use App\Models\Gradepayvalue;
use App\Models\User;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use App\Services\CelebrationService;
use Throwable;
use Illuminate\Support\Facades\Session;


class DashboardController extends Controller
{

	use CalendarableModelTrait, AutoUpdateTrait;

	protected $celebrationService;

	public function __construct(CelebrationService $celebrationService)
	{
		$this->middleware(['auth']);
		$this->celebrationService = $celebrationService;
	}


	public function index()
	{
		// $autoUpdateData = $this->general();
		// $alertVersionUpgradeEnable = $autoUpdateData['alertVersionUpgradeEnable'];
		// $alertBugEnable =  $autoUpdateData['alertBugEnable'];

		/**
			 * ============================================
			 * RUN ONLY ON YEAR CHANGE (ONLY ONCE PER YEAR)
			 * ============================================
			 */

			$today = Carbon::today();

			/**
			 * CURRENT YEAR
			 */
			$currentYear = $today->year;

			/**
			 * GET LAST EXECUTED YEAR
			 */
			$alreadyExecutedYear = DB::table('settings')
				->where('key', 'leave_remaining_reset_year')
				->value('value');

			/**
			 * ============================================
			 * IF YEAR CHANGED THEN RUN COMMAND
			 * ============================================
			 */

			if ($alreadyExecutedYear != $currentYear) {

				/**
				 * RUN COMMANDS
				 */
				Artisan::call('leave:reset');
				Artisan::call('leave:reset-raw');

				/**
				 * SAVE CURRENT EXECUTED YEAR
				 */
				DB::table('settings')->updateOrInsert(
					[
						'key' => 'leave_remaining_reset_year'
					],
					[
						'value' => $currentYear
					]
				);
			}

			/**
			 * ============================================
			 * DASHBOARD DATA
			 * ============================================
			 */

		$currentDate = date('Y-m-d');
		$employees = Employee::with(['department:id,department_name', 'designation:id,designation_name', 'namePrefix', 'college:id,name'])
			->select('id', 'prefix_id', 'college_id', 'first_name', 'last_name', 'email', 'department_id', 'designation_id', 'is_active', 'created_at')
			->where('is_active', 1)
			->where(function ($query) use ($currentDate) {
				$query->whereNull('exit_date')
					->orWhere('exit_date', '>=', $currentDate)
					->orWhere('exit_date', '0000-00-00');
			})
			->orderByDesc('id')
			->get();

		$departments = $employees->groupBy('department_id');


		$dept_count_array = [];
		$dept_name_array = [];
		$dept_bgcolor_array = [];
		$dept_hover_bgcolor_array = [];

		mt_srand(127);
		if ($departments) {
			foreach ($departments as $key => $dept) {
				$r = mt_rand(0, 255);
				$g = mt_rand(0, 255);
				$b = mt_rand(0, 255);
				$dept_bgcolor_array[] = 'rgba(' . $r . ',' . $g . ',' . $b . ', 0.7)';
				$dept_hover_bgcolor_array[] = 'rgb(' . $r . ',' . $g . ',' . $b . ')';

				$dept_count_array[] = $dept->count();
				if ($key == null) {
					$dept_name_array[] = __('No Department');
				} else {
					$dept_name_array[] = $dept->first()->department->department_name;
				}
			}
		}


		$designations = $employees->groupBy('designation_id');

		$desig_count_array = [];
		$desig_name_array = [];
		$desig_bgcolor_array = [];
		$desig_hover_bgcolor_array = [];
		mt_srand(200);
		if ($designations) {
			foreach ($designations as $key => $desig) {
				$r = mt_rand(0, 255);
				$g = mt_rand(0, 255);
				$b = mt_rand(0, 255);
				$desig_bgcolor_array[] = 'rgba(' . $r . ',' . $g . ',' . $b . ', 0.7)';
				$desig_hover_bgcolor_array[] = 'rgb(' . $r . ',' . $g . ',' . $b . ')';
				$desig_count_array[] = $desig->count();
				if ($key == null) {
					$desig_name_array[] = __('No Designation');
				} else {
					$desig_name_array[] = $desig->first()->designation->designation_name;
				}
			}
		}

		// $attendance_count = Attendance::where('attendance_date', now()->format('Y-m-d'))->distinct('employee_id')->count();


		// $leave_count = leave::where('start_date', '<=', now()->format('Y-m-d'))
		// 	->where('end_date', '>=', now()->format('Y-m-d'))->count();

		// $total_expense_raw = FinanceExpense::sum('amount');
		// $total_deposit_raw = FinanceDeposit::sum('amount');
		// $total_salaries_paid = Payslip::sum('net_salary');


		// if (config('variable.currency_format') == 'suffix') {
			// $total_expense = $total_expense_raw . config('variable.currency');
			// $total_expense = number_format((float)$total_expense_raw, 3, '.', '') . config('variable.currency');
			// $total_deposit = $total_deposit_raw . config('variable.currency');
			// $total_salaries_paid = $total_salaries_paid . config('variable.currency');
		// } else {
			// $total_expense = config('variable.currency') . $total_expense_raw;
			// $total_expense = config('variable.currency') . number_format((float)$total_expense_raw, 3, '.', '');
			// $total_deposit = config('variable.currency') . $total_deposit_raw;
			// $total_salaries_paid = config('variable.currency') . $total_salaries_paid;
		// }


		// $months = [];
		// for (
		// 	$i = 0;
		// 	$i < 6;
		// 	$i++
		// ) {
		// 	$months[] = date("F-Y", strtotime(date('Y-m-01') . " -$i months"));
		// }

		// $payslips = Payslip::all('id', 'net_salary', 'month_year');

		// for ($i = 5; $i >= 0; $i--) {
		// 	$payslips_last_six_months[$months[$i]] = $payslips->where('month_year', $months[$i])->sum('net_salary');
		// }

		// $per_month_payment = array_values($payslips_last_six_months);
		// $per_month = array_keys($payslips_last_six_months);


		// $this_month_payment = $payslips->where('month_year', date('F-Y'))->sum('net_salary');
		// $last_six_month_payment = $payslips->whereIn('month_year', $months)->sum('net_salary');


		// $companies = company::select('id', 'company_name')->get();
		// $colleges = College::select('id', 'name')->get();
		// $leave_types = LeaveType::select('id', 'leave_type', 'allocated_day')->get();
		// $travel_types = TravelType::select('id', 'arrangement_type')->get();
		// $training_types = TrainingType::select('id', 'type')->get();
		// $trainers = Trainer::select('id', 'first_name', 'last_name')->get();
		// $clients = Client::select('id', 'name')->get();
		// $clients = Client::select('id', 'first_name', 'last_name')->get();

		// $projects = Project::select('id', 'title', 'project_status')->get();

		// $projects_group = $projects->groupBy('project_status');

		// $project_count_array = [];
		// $project_name_array = [];

		// foreach ($projects_group as $key => $item) {
		// 	// $project_count_array[] = $item->count();
		// 	$project_name_array[] = $key;
		// }

		// $completed_projects = $projects->where('project_status', 'completed')->count();

		$announcements = Announcement::with(['college', 'announcementType'])->latest()->get();
		foreach ($announcements as $announcement) {
			$departmentIds = array_filter(explode(',', (string)$announcement->department_id));
			if (count($departmentIds) > 0) {
				$deptNames = department::whereIn('id', $departmentIds)->pluck('department_name')->toArray();
				$announcement->setAttribute('department_names', implode(', ', $deptNames));
			} else {
				$announcement->setAttribute('department_names', trans('file.All_Department'));
			}
		}

		$announcement_types = AnnouncementType::where('status', 'Active')->withCount('announcements')->orderBy('id', 'asc')->get();
		$total_announcements_count = Announcement::count();

		$ticket_count = SupportTicket::where('ticket_status', 'open')->count();

		$total_departments_count = department::where('status', 'Active')->count();
		if ($total_departments_count === 0) {
			$total_departments_count = department::count();
		}

		$total_designations_count = designation::where('status', 'Active')->count();
		if ($total_designations_count === 0) {
			$total_designations_count = designation::count();
		}

		$celebrationData = null;
		if (Auth::check()) {
			$authEmployee = Auth::user()->employee ?: Employee::find(Auth::id());
			if ($authEmployee) {
				$authEmployee->loadMissing(['department:id,department_name', 'designation:id,designation_name', 'namePrefix']);
			}
			$celebrationData = $this->celebrationService->getCelebrationForEmployee($authEmployee);
		}
		$todayCelebrations = $this->celebrationService->getOrganizationCelebrationsToday();
		$tenureData = $this->getUpcomingTenureData();

		return view('dashboard.admin_dashboard', compact(
			'employees',
			'dept_count_array',
			'dept_name_array',
			'dept_bgcolor_array',
			'dept_hover_bgcolor_array',
			'desig_count_array',
			'desig_name_array',
			'desig_bgcolor_array',
			'desig_hover_bgcolor_array',
			'announcements',
			'announcement_types',
			'total_announcements_count',
			'ticket_count',
			'total_departments_count',
			'total_designations_count',
			'celebrationData',
			'todayCelebrations',
			'tenureData'
		));
		// return view('dashboard.admin_dashboard', compact('employees', 'attendance_count', 'leave_count', 'total_expense_raw', 'total_deposit_raw', 'total_expense', 'total_deposit', 'total_salaries_paid',
		// 	'dept_count_array', 'dept_name_array', 'dept_bgcolor_array', 'dept_hover_bgcolor_array',
		// 	'desig_count_array', 'desig_name_array', 'desig_bgcolor_array', 'desig_hover_bgcolor_array',
		// 	'payslips', 'companies', 'leave_types',
		// 	'training_types', 'trainers', 'travel_types', 'clients', 'projects',
		// 	'project_count_array', 'project_name_array', 'completed_projects',
		// 	'announcements', 'ticket_count', 'per_month', 'per_month_payment', 'months', 'this_month_payment', 'last_six_month_payment',
		//     'alertBugEnable','alertVersionUpgradeEnable'
		// ));
	}

	public function profile()
	{
		$user = auth()->user();

		$employee = Employee::find($user->id);

		if (!$employee) {
			if ($user->role_users_id == 3) {
				return view('profile.user_profile', compact('user'));
			}

			return view('profile.user_profile', compact('user'));
		} else {
			$statuses = status::select('id', 'status_title')->get();


			$countries = DB::table('countries')->select('id', 'name')->get();
			$document_types = DocumentType::select('id', 'document_type')->get();

			$education_levels = QualificationEducationLevel::select('id', 'name')->get();
			$language_skills = QualificationLanguage::select('id', 'name')->get();
			$general_skills = QualificationSkill::select('id', 'name')->get();
			$relations = DB::table('family_relation')->select('id', 'name')->get();
			$employee_address = DB::table('employee_address')->where('employee_id', $employee->id)->first();

			$certificate = DB::table('employee_certificate_attests')->where('employee_id', $employee->id)->first();

			// employee_contacts
			$employee_contacts = DB::table('employee_contacts')->where('employee_id', $employee->id)->first();

			// employee_qualificaitons
			$employee_qualificaitons = DB::table('employee_qualificaitons')->where('employee_id', $employee->id)->first();


			// employee_work_experience
			$employee_work_experience = DB::table('employee_work_experience')->where('employee_id', $employee->id)->first();

			$salary_basics = SalaryBasic::where('employee_id', $employee->id)
                            ->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
                            ->get();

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
			->where('award_details.status', 1)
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

            // if ($warnings_data->isEmpty()) {
            //     return datatables()->of(collect([]))->make(true);
            // }


            foreach ($warnings_data as $item) {
                $other_consulting_officer_Ids = !empty($item->other_consulting_officer) ? explode(',', $item->other_consulting_officer) : [];
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = !empty($designationIds) ? DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray() : [];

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


            // if ($terminations_data->isEmpty()) {
            //     return datatables()->of(collect([]))->make(true);
            // }


            foreach ($terminations_data as $item) {
                $other_consulting_officer_Ids = !empty($item->other_consulting_officer) ? explode(',', $item->other_consulting_officer) : [];
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = !empty($designationIds) ? DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray() : [];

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
            ->where('employees.department_id', $emp_designation_id_resignation->department_id)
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

            // $projects = DB::table('projects')
            // ->join('employees', 'projects.employee_id', '=', 'employees.id')
            // ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            // ->join('designations', 'employees.designation_id', '=', 'designations.id')
            // ->join('fundingagency', 'projects.fundagency_id', '=', 'fundingagency.id')
            // ->select('projects.*', 'employees.first_name', 'employees.last_name', 'fundingagency.name as fundingagency_name', 'name_prefixes.prefix_name', 'designations.designation_name')
            // ->where('projects.employee_id', $employee->id)
            // // ->where('projects.status', 2)
            // ->orderBy('projects.id', 'DESC')
            // ->get();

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

				// comma separated names
				$leave->reporting_employee_names = implode(', ', $employeeNames);
			}

            // leave details end 

            $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee->id)->first();

            $remaining_leave_data = [];

            if ($employeeLeaveTypeDetail) {
                // Decode only one serialized field which contains both allocated and remaining days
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
            // dd($remaining_leave_data);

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
            // ->where('payslips.month_year', $selected_date)
            ->where('payslips.employee_id', $employee->id)
            ->orderByDesc('payslips.id')
            ->get();


            $gradepays = GradePay::select('id', 'grade_pay_name', 'grade_pay_band', 'grade_pay_level', 'status')->orderBy('grade_pay_name', 'asc')->get();
            $gradepayvalue = Gradepayvalue::select('id', 'gradepayvalue_name', 'gradepay_id', 'year', 'status')->get();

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

			return view('profile.employee_profile', compact(
				'user',
				'employee',
				'statuses',
				'countries',
				'document_types',
				'education_levels',
				'language_skills',
				'general_skills',
				'relations',
				'salary_basics',
				'employee_address',
				'certificate',
				'employee_contacts',
				'employee_qualificaitons',
				'employee_work_experience',
				'award_details',
                'tickets',
                'warnings_data',
                'terminations_data',
                'resignations',
                'traning_details',
                // 'projects',
                'leave_details',
                'remaining_leave_data',
                'remaining_leave_history_data',
                'payslips',
                'probations',
                'increments',
                'promotions_data',
                'appointment_letters',
                'noc_applications',
                'gradepays',
                'gradepayvalue',
			));
		}
	}

	// public function profile_for_report($id)
	// {
	// 	$user = User::find($id);
	// 	// $user = auth()->user();

	// 	$employee = Employee::find($id);
	// 	// $employee = Employee::find($user->id);

	// 	// if (!$employee) {
	// 	// 	if ($user->role_users_id == 3) {
	// 	// 		return view('profile.user_profile', compact('user'));
	// 	// 	}

	// 	// 	return view('profile.user_profile', compact('user'));
	// 	// } else {

	// 		$statuses = status::select('id', 'status_title')->get();


	// 		$countries = DB::table('countries')->select('id', 'name')->get();
	// 		$document_types = DocumentType::select('id', 'document_type')->get();

	// 		$education_levels = QualificationEducationLevel::select('id', 'name')->get();
	// 		$language_skills = QualificationLanguage::select('id', 'name')->get();
	// 		$general_skills = QualificationSkill::select('id', 'name')->get();
	// 		$employee_address = DB::table('employee_address')->where('employee_id', $employee->id)->first();

	// 		$certificate = DB::table('employee_certificate_attests')->where('employee_id', $employee->id)->first();

	// 		// employee_contacts
	// 		$employee_contacts = DB::table('employee_contacts')->where('employee_id', $employee->id)->first();

	// 		// employee_qualificaitons
	// 		$employee_qualificaitons = DB::table('employee_qualificaitons')->where('employee_id', $employee->id)->first();


	// 		// employee_work_experience
	// 		$employee_work_experience = DB::table('employee_work_experience')->where('employee_id', $employee->id)->first();

	// 		$salary_basics = SalaryBasic::where('employee_id', $employee->id)
	// 			->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
	// 			->get();

	// 		$award_details = DB::table('award_details')
	// 			->leftJoin('employees as approver', 'award_details.approved_rejected_by', '=', 'approver.id')
	// 			->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
	// 			->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
	// 			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
	// 			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
	// 			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
	// 			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
	// 			->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
	// 			->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
	// 			->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
	// 			->select(
	// 				'award_details.*',
	// 				'employees.first_name',
	// 				'employees.last_name',
	// 				'designations.designation_name',
	// 				'name_prefixes.prefix_name',
	// 				'departments.department_name',
	// 				'colleges.name as college_name',
	// 				'awarding_body_organizations.name as awarding_body_organization',
	// 				'level_of_awards.name as level_of_award',
	// 				'category_of_awards.name as category_field_of_award',

	// 				'approver_prefix.prefix_name as approver_prefix_name',
	// 				'approver.first_name as approver_first_name',
	// 				'approver.last_name as approver_last_name'
	// 			)
	// 		->where('award_details.user_id', $employee->id)
	// 		->where('award_details.status', 1)
	// 		->orderBy('award_details.id', 'DESC')
	// 		->get();


    //         $tickets = SupportTicket::with('college:id,name', 'employee:id,id,first_name,last_name,prefix_id', 'department:id,department_name', 'employee.namePrefix:id,prefix_name')
    //         ->where('employee_id', $employee->id)
    //         ->get();

    //         $warnings_query = DB::table('warnings')
    //         ->join('employees', 'warnings.warning_to', '=', 'employees.id')
    //         ->join('warnings_type', 'warnings.warning_type', '=', 'warnings_type.id')
    //         ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //         ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
    //         ->select(
    //             'warnings.*',
    //             'colleges.name as college_name',
    //             'warnings_type.warning_title',
    //             DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
    //         );

    //         $emp_designation_id = DB::table('employees')->where('id', $employee->id)->value('designation_id');

    //         $employee_id = $employee->id;

    //         $warnings_query->where(function ($query) use ($employee_id, $emp_designation_id) {
    //             $query->where('warnings.warning_to', $employee_id)
    //                 ->orWhereRaw("FIND_IN_SET(?, warnings.other_consulting_officer)", [$emp_designation_id]);
    //         });

    //         $warnings_data = $warnings_query->get();

    //         if ($warnings_data->isEmpty()) {
    //             return datatables()->of(collect([]))->make(true);
    //         }


    //         foreach ($warnings_data as $item) {
    //             $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
    //             $designationIds = array_map('intval', $other_consulting_officer_Ids);

    //             $designationseNames = DB::table('designations')
    //                 ->whereIn('id', $designationIds)
    //                 ->pluck('designation_name')
    //                 ->toArray();

    //             $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
    //         }



    //         $terminations_query = DB::table('terminations')
    //             ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
    //             ->join('termination_types', 'terminations.termination_type', '=', 'termination_types.id')
    //             ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //             ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
    //             ->select(
    //                 'terminations.*',
    //                 'colleges.name as college_name',
    //                 'termination_types.termination_title',
    //                 DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
    //             );



    //         $emp_designation_id = DB::table('employees')->where('id', $employee_id)->value('designation_id');

    //         $terminations_query->where(function ($query) use ($employee_id, $emp_designation_id) {
    //             $query->where('terminations.terminated_employee', $employee_id)
    //                 ->orWhereRaw("FIND_IN_SET(?, terminations.other_consulting_officer)", [$emp_designation_id]);
    //         });

    //         $terminations_data = $terminations_query->get();


    //         if ($terminations_data->isEmpty()) {
    //             return datatables()->of(collect([]))->make(true);
    //         }


    //         foreach ($terminations_data as $item) {
    //             $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
    //             $designationIds = array_map('intval', $other_consulting_officer_Ids);

    //             $designationseNames = DB::table('designations')
    //                 ->whereIn('id', $designationIds)
    //                 ->pluck('designation_name')
    //                 ->toArray();

    //             $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
    //         }


    //         $emp_designation_id_resignation = DB::table('employees')->where('id', $employee->id)->first();
    //         $resignations = DB::table('resignations')

    //         ->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
    //         ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //         ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
    //         ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
    //         ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
    //         ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

    //         ->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
    //         ->where('employees.department_id', $emp_designation_id_resignation->department_id)
    //         ->orderBy('resignations.id', 'DESC')
    //         ->get();


    //         $traning_details = DB::table('traning_details')
    //         ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
    //         ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //         ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
    //         ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
    //         ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

    //         ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
    //         ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
    //         ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
    //         ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
    //         ->select(
    //             'traning_details.*',
    //             'employees.first_name',
    //             'employees.last_name',
    //             'designations.designation_name',
    //             'name_prefixes.prefix_name',
    //             'departments.department_name',
    //             'colleges.name as college_name',

    //             'type_of_tranings.name as type_of_traning',
    //             'mode_of_tranings.name as mode_of_traning',
    //             'organizing_institute_agency.name as organizing_institution_agency',
    //             'platforms.name as platform',
    //         )
    //         ->where('traning_details.user_id', $employee->id)
    //         ->orderBy('traning_details.id', 'DESC')
    //         ->get();

    //         // $projects = DB::table('projects')
    //         // ->join('employees', 'projects.employee_id', '=', 'employees.id')
    //         // ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //         // ->join('designations', 'employees.designation_id', '=', 'designations.id')
    //         // ->join('fundingagency', 'projects.fundagency_id', '=', 'fundingagency.id')
    //         // ->select('projects.*', 'employees.first_name', 'employees.last_name', 'fundingagency.name as fundingagency_name', 'name_prefixes.prefix_name', 'designations.designation_name')
    //         // ->where('projects.employee_id', $employee->id)
    //         // // ->where('projects.status', 2)
    //         // ->orderBy('projects.id', 'DESC')
    //         // ->get();

    //         $leave_details = DB::table('leaves')
	// 			->leftjoin('employees', 'leaves.employee_id', '=', 'employees.id')
	// 			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
	// 			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
	// 			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
	// 			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
	// 			->leftjoin('leave_types', 'leaves.leave_type_id', '=', 'leave_types.id')
    //             ->leftjoin('employee_types', 'leaves.employee_category_id', '=', 'employee_types.id')
    //             ->leftjoin('statuses', 'leaves.nature_of_employment_id', '=', 'statuses.id')
	// 			->select(
	// 				'leaves.*',
	// 				'employees.first_name',
	// 				'employees.last_name',
	// 				'designations.designation_name',
	// 				'name_prefixes.prefix_name',
	// 				'departments.department_name',
	// 				'colleges.name as college_name',
	// 				'leave_types.leave_type as leave_type_name',
    //                 'employee_types.name as employee_category',
    //                 'statuses.status_title as nature_of_employment',
	// 			)
	// 		->where('leaves.employee_id', $employee->id)
	// 		// ->where('leaves.status', 1)
	// 		->orderByRaw("FIELD(leaves.status, 'Pending', 'Approved', 'Rejected') ASC")
	// 		->orderBy('leaves.id', 'DESC')
	// 		->get();

    //         $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee->id)->first();

    //         $remaining_leave_data = [];

    //         if ($employeeLeaveTypeDetail) {
    //             // Decode only one serialized field which contains both allocated and remaining days
    //             $leaveTypes = @unserialize($employeeLeaveTypeDetail->leave_type_detail) ?: [];

    //             foreach ($leaveTypes as $leave) {
    //                 $remaining_leave_data[] = [
    //                     'leave_type_id' => $leave['leave_type_id'] ?? null,
    //                     'leave_type' => $leave['leave_type'] ?? '',
    //                     'allocated_day' => (int)($leave['allocated_day'] ?? 0),
    //                     'remaining_allocated_day' => (int)($leave['remaining_allocated_day'] ?? 0),
    //                 ];
    //             }
    //         }
    //         // dd($remaining_leave_data);

    //         $payslips = Payslip::leftJoin('employees', 'payslips.employee_id', '=', 'employees.id')
    //         ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
    //         ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
    //         ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
    //         ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
    //         ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
    //         ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
    //         ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
    //         ->select(
    //             'payslips.*',
    //             'employees.first_name',
    //             'employees.last_name',
    //             'designations.designation_name',
    //             'name_prefixes.prefix_name',
    //             'departments.department_name',
    //             'colleges.name as college_name',
    //             'employee_types.name as employee_category',
    //             'statuses.status_title as nature_of_employment',
    //             'employee_bank_accounts.account_holder_name',
    //             'employee_bank_accounts.account_number',
    //             'employee_bank_accounts.bank_name',
    //             'employee_bank_accounts.bank_code',
    //             'employee_bank_accounts.branch_address',
    //             'employee_bank_accounts.branch_city',
    //             'employee_bank_accounts.branch_state',
    //             'employee_bank_accounts.branch_country',
    //         )
    //         // ->where('payslips.month_year', $selected_date)
    //         ->where('payslips.employee_id', $employee->id)
    //         ->get();


    //         $gradepays = GradePay::select('id', 'grade_pay_name', 'grade_pay_band', 'grade_pay_level', 'status')->orderBy('grade_pay_name', 'asc')->get();
    //         $gradepayvalue = Gradepayvalue::select('id', 'gradepayvalue_name', 'gradepay_id', 'year', 'status')->get();



	// 		return view('profile.employee_profile', compact(
	// 			'user',
	// 			'employee',
	// 			'statuses',
	// 			'countries',
	// 			'document_types',
	// 			'education_levels',
	// 			'language_skills',
	// 			'general_skills',
	// 			'salary_basics',
	// 			'employee_address',
	// 			'certificate',
	// 			'employee_contacts',
	// 			'employee_qualificaitons',
	// 			'employee_work_experience',
	// 			'award_details',
    //             'tickets',
    //             'warnings_data',
    //             'terminations_data',
    //             'resignations',
    //             'traning_details',
    //             // 'projects',
    //             'leave_details',
    //             'remaining_leave_data',
    //             'payslips',

    //             'gradepays',
    //             'gradepayvalue',
	// 		));
	// 	// }
	// }

	public function profile_update(Request $request, $id)
	{

		if (!env('USER_VERIFIED')) {
			return redirect()->back()->with('msg', 'This feature is disabled for demo!');
		}
		$user = User::findOrFail($id);

		$validator = Validator::make(
			$request->all(),
			[
				'first_name' => 'required|unique:users,first_name,' . $id,
				'last_name' => 'required|unique:users,last_name,' . $id,
				'username' => 'required|unique:users,username,' . $id,
				'email' => 'required|email|unique:users,email,' . $id,
				'contact_no' => 'required|unique:users,contact_no,' . $id,
				'profile_photo' => 'nullable|image|max:10240|mimes:jpeg,png,jpg,gif',
			]
		);


		if ($validator->fails()) {
			return redirect()->back()->withErrors($validator)->withInput();
		}
		$photo = $request->profile_photo;


		if (isset($photo)) {
			$new_user = $request->username;
			if ($photo->isValid()) {
				$file_name = preg_replace('/\s+/', '', $new_user) . '_' . time() . '.' . $photo->getClientOriginalExtension();
				$photo->storeAs('profile_photos', $file_name);
				$user->profile_photo = $file_name;
			}
		}

		$username = strtolower(trim($request->username));
		$contact_no = $request->contact_no;
		$email = strtolower(trim($request->email));

		$user->first_name = $request->first_name;
		$user->last_name = $request->last_name;
		$user->username = $username;
		$user->contact_no = $contact_no;
		$user->email = $email;

		$user->save();

		if ($user->role_users_id == 3) {
			User::whereId($user->id)->update([
				'username' => $username,
				'contact_no' => $contact_no,
				'email' => $email
			]);
			$this->setSuccessMessage(__('College Admin Info Updated'));

			return redirect()->route('profile');
		}

		$this->setSuccessMessage(__('User Info Updated'));

		return redirect()->route('profile');
	}

	public function employeeProfileUpdate(Request $request, $id)
	{
		$empId = is_object($id) ? $id->id : $id;

		// ---- Authorization: apna profile, admin ya permission wala hi save kar sakta hai ----
		$authUser = Auth::user();
		if (!$authUser || !(
			$authUser->can('modify-details-employee')
			|| $authUser->id == $empId
			|| $authUser->role_users_id == 1
			|| $authUser->role_users_id == 3
		)) {
			return response()->json(['error' => __('You are not authorized to perform this action.')], 403);
		}

		$employee = Employee::find($empId);
		if (!$employee) {
			return response()->json(['error' => __('Record not found.')], 404);
		}

		// ---- Normalise ----
		$requestKeys = $request->all();

		$rawContact = array_key_exists('contact_no', $requestKeys) ? trim((string) $requestKeys['contact_no']) : null;
		if ($rawContact !== null) {
			// users.contact_no NOT NULL hai -> khaali value ko '' rakho, NULL nahi
			$request->merge(['contact_no' => $rawContact === '' ? null : $rawContact]);
		}
		if (array_key_exists('email', $requestKeys)) {
			$request->merge(['email' => $requestKeys['email'] ? strtolower(trim($requestKeys['email'])) : null]);
		}
		$requestKeys = $request->all();

		$validator = Validator::make(
			$request->all(),
			[
				'first_name' => 'nullable|string|max:191',
				'last_name' => 'nullable|string|max:191',
				'full_name_hi' => 'nullable|string|max:255',
				'father_name' => 'nullable|string|max:255',
				'mother_name' => 'nullable|string|max:255',
				'email' => 'nullable|email|max:64|unique:users,email,' . $empId,
				'contact_no' => 'nullable|max:15|unique:users,contact_no,' . $empId,
				'gender' => 'nullable|string|max:191',
				'marital_status' => 'nullable|string|max:191',
				'place_of_birth' => 'nullable|string|max:255',
				'nationality' => 'nullable|string|max:255',
				'blood_group' => 'nullable|string|max:255',
				'height' => 'nullable|string|max:255',
				'epic_no' => 'nullable|string|max:191',
				'adhar_number' => 'nullable|string|max:30',
				'pan_number' => 'nullable|string|max:30',
				'identification1' => 'nullable|string|max:255',
				'identification2' => 'nullable|string|max:255',
				'goverment_varical_allowted' => 'nullable|string|max:250',
				'marriege_registration_no' => 'nullable|string|max:255',
				'group_name' => 'nullable|string|max:10',
				'city' => 'nullable|string|max:64',
				'state' => 'nullable|string|max:64',
				'country' => 'nullable|string|max:64',
				'zip_code' => 'nullable|string|max:24',
			]
		);

		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()], 422);
		}

		// ---- Date fields: form se aayi kisi bhi format ko Y-m-d me badlo ----
		$dateErrors = [];
		$dateValues = [];
		$dateFields = ['joining_date', 'date_of_birth', 'exit_date', 'marriege_registration_date'];

		foreach ($dateFields as $field) {
			if (!array_key_exists($field, $requestKeys)) {
				continue;
			}

			$value = trim((string) $requestKeys[$field]);

			// 'N/A' / khaali / invalid legacy date (0000-00-00, -0001) -> NULL
			if ($value === '' || strcasecmp($value, 'N/A') === 0
				|| str_contains($value, '0000') || str_contains($value, '--') || str_contains($value, '-0001')) {
				$dateValues[$field] = null;
				continue;
			}

			$fmt = null;
			foreach (['Y-m-d', 'd-m-Y', 'd/m/Y', 'd.m.Y', 'd M Y', 'd-M-Y'] as $try) {
				$dt = \DateTime::createFromFormat('!' . $try, $value);
				if ($dt instanceof \DateTime && $dt->format($try) === $value) {
					$fmt = $try;
					break;
				}
			}

			if ($fmt === null) {
				$dateErrors[] = __('Invalid date') . ' "' . $field . '": ' . $value;
				continue;
			}

			$dateValues[$field] = \DateTime::createFromFormat('!' . $fmt, $value)->format('Y-m-d');
		}

		if ($dateErrors) {
			return response()->json(['errors' => $dateErrors], 422);
		}

		// ---- employees: sirf wo columns jo is form me hain aur request me actually aaye ----
		// (address/city/state/... is form me nahi hai -> unhe chhoo bhi mat, warna NULL ho jaate)
		$employeeTextFields = [
			'first_name', 'last_name', 'full_name_hi', 'father_name', 'mother_name',
			'group_name', 'place_of_birth', 'gender', 'marital_status', 'nationality',
			'adhar_number', 'pan_number', 'epic_no', 'height', 'blood_group',
			'identification1', 'identification2', 'goverment_varical_allowted',
			'marriege_registration_no', 'address', 'city', 'state', 'country',
			'zip_code', 'email', 'contact_no',
		];

		$requestKeys = $request->all();
		$data = [];

		foreach ($employeeTextFields as $field) {
			if (!array_key_exists($field, $requestKeys)) {
				continue;
			}
			$value = $requestKeys[$field];
			$value = is_string($value) ? trim($value) : $value;

			// NOT NULL column -> khaali string rakho, NULL kabhi nahi
			if ($field === 'goverment_varical_allowted') {
				$data[$field] = ($value === '' || $value === null) ? ($employee->goverment_varical_allowted ?: 'No') : $value;
				continue;
			}

			// contact_no users table me NOT NULL hai
			if ($field === 'contact_no') {
				$data[$field] = ($value === '' || $value === null) ? '' : $value;
				continue;
			}

			$data[$field] = ($value === '') ? null : $value;
		}

		foreach ($dateValues as $field => $value) {
			$data[$field] = $value;
		}

		// ---- users: sirf apne columns ----
		$user = [];
		foreach (['first_name', 'last_name', 'email', 'contact_no'] as $field) {
			if (array_key_exists($field, $requestKeys)) {
				$value = is_string($requestKeys[$field]) ? trim($requestKeys[$field]) : $requestKeys[$field];
				if ($field === 'contact_no') {
					$user[$field] = ($value === '' || $value === null) ? '' : $value;
				} else {
					$user[$field] = ($value === '') ? null : $value;
				}
			}
		}

		if (!$data && !$user) {
			return response()->json(['success' => true, 'message' => __('Data updated successfully.')]);
		}

		DB::beginTransaction();
		try {
			if ($user) {
				User::whereId($empId)->update($user);
			}
			if ($data) {
				employee::whereId($empId)->update($data);
			}

			DB::commit();
		} catch (\Exception $e) {
			DB::rollback();
			if ($request->ajax() || $request->wantsJson()) {
				return response()->json(['error' =>  $e->getMessage()]);
			}
			return redirect()->back()->with('error', $e->getMessage());
		} catch (\Throwable $e) {
			DB::rollback();
			if ($request->ajax() || $request->wantsJson()) {
				return response()->json(['error' => $e->getMessage()]);
			}
			return redirect()->back()->with('error', $e->getMessage());
		}

		if ($request->ajax() || $request->wantsJson()) {
			return response()->json(['success' => true, 'message' => __('Data updated successfully.')]);
		}
		return redirect()->back()->with('success', __('Data updated successfully.'));
	}


	public function change_password(Request $request, $id)
	{

		if (!env('USER_VERIFIED')) {
			return redirect()->back()->with('msg', 'This feature is disabled for demo!');
		}

		$user = User::findOrFail($id);

		$validator = Validator::make(
			$request->all(),
			[
				'password' => 'required|min:4|confirmed',
			]
		);


		if ($validator->fails()) {
			return redirect()->back()->withErrors($validator)->withInput();
		}


		$user->password = bcrypt($request->password);
		$user->save();

		$this->setSuccessMessage(__('Password has been changed'));

		return redirect('login')->with(Auth::logout());
	}


	protected function getIp($ip)
	{
		$data  = [];
		$data  = str_split($ip);
		$length = strlen($ip) . '<br>';

		$count = 0;
		$get_ip = "";
		for ($i = 0; $i < $length; $i++) {
			if ($data[$i] == '.') {
				$count++;
			}
			$get_ip .= $data[$i];
			if ($count == 3) {
				break;
			}
		}

		return $get_ip;
	}


	public function employeeDashboard(Request $request)
	{
		$user = auth()->user();

		/**
			 * ============================================
			 * RUN ONLY ON YEAR CHANGE (ONLY ONCE PER YEAR)
			 * ============================================
			 */

			$today = Carbon::today();

			/**
			 * CURRENT YEAR
			 */
			$currentYear = $today->year;

			/**
			 * GET LAST EXECUTED YEAR
			 */
			$alreadyExecutedYear = DB::table('settings')
				->where('key', 'leave_remaining_reset_year')
				->value('value');

			/**
			 * ============================================
			 * IF YEAR CHANGED THEN RUN COMMAND
			 * ============================================
			 */

			if ($alreadyExecutedYear != $currentYear) {

				/**
				 * RUN COMMANDS
				 */
				Artisan::call('leave:reset');
				Artisan::call('leave:reset-raw');

				/**
				 * SAVE CURRENT EXECUTED YEAR
				 */
				DB::table('settings')->updateOrInsert(
					[
						'key' => 'leave_remaining_reset_year'
					],
					[
						'value' => $currentYear
					]
				);
			}

			/**
			 * ============================================
			 * DASHBOARD DATA
			 * ============================================
			 */

		$employee = Employee::with(['department:id,department_name', 'officeShift', 'namePrefix', 'college:id,name', 'designation:id,designation_name'])->findOrFail($user->id);
		$current_day_in = strtolower(Carbon::now()->format('l')) . '_in' ?? null;
		$current_day_out = strtolower(Carbon::now()->format('l')) . '_out' ?? null;

		$shift_in = $employee->officeShift->$current_day_in ?? null;
		$shift_out = $employee->officeShift->$current_day_out ?? null;
		$shift_name = $employee->officeShift->shift_name ?? null;

		$announcements = Announcement::with(['college', 'announcementType'])
			->where('college_id', $employee->college_id)
			->where(function ($query) use ($employee) {
				$query->whereRaw("FIND_IN_SET(?, department_id)", [$employee->department_id])
					->orWhere('department_id', '0')
					->orWhereNull('department_id');
			})
			->latest()
			->get();

		foreach ($announcements as $announcement) {
			$departmentIds = array_filter(explode(',', (string)$announcement->department_id));
			if (count($departmentIds) > 0) {
				$deptNames = department::whereIn('id', $departmentIds)->pluck('department_name')->toArray();
				$announcement->setAttribute('department_names', implode(', ', $deptNames));
			} else {
				$announcement->setAttribute('department_names', trans('file.All_Department'));
			}
		}

		$total_announcements_count = $announcements->count();
		$announcement_types = AnnouncementType::where('status', 'Active')->orderBy('id', 'asc')->get();
		foreach ($announcement_types as $atype) {
			$atype->announcements_count = $announcements->where('announcement_type_id', $atype->id)->count();
		}

		$employee_award_count = DB::table('award_details')->where('user_id', $user->id)->count();

        $holidays = Holiday::where('status', 1)
			->where('end_date', '>=', now()->format('Y-m-d'))
			->where('college_id', $employee->college_id)
			->select('id', 'event_name', 'start_date', 'end_date')->latest()->take(3)->get();

		$leave_types = LeaveType::select('id', 'leave_type', 'allocated_day')->get();
		$travel_types = TravelType::select('id', 'arrangement_type')->get();


		// $assigned_projects = EmployeeProject::with(['assignedProjects' => function ($query) use ($employee) {
		// 	$query->where('project_status', '!=', 'completed')->select('id', 'title', 'project_status');
		// },])
		// 	->where('employee_id', $employee->id)->get();
		// // $assigned_projects_count = $assigned_projects->count();
		// $assigned_projects_count = 0;
		// foreach ($assigned_projects as $task) {
		// 	if (count($task->assignedProjects) != 0) {
		// 		$assigned_projects_count++;
		// 	}
		// }


		// $assigned_tasks = EmployeeTask::with(['assignedTasks' => function ($query) use ($employee) {
		// 	$query->where('task_status', '!=', 'completed')->select('id', 'task_name', 'task_status');
		// },])
		// 	->where('employee_id', $employee->id)->get();

		// // $assigned_tasks_count = $assigned_tasks->count();
		// $assigned_tasks_count = 0;
		// foreach ($assigned_tasks as $task) {
		// 	if (count($task->assignedTasks) != 0) {
		// 		$assigned_tasks_count++;
		// 	}
		// }


		$assigned_tickets = EmployeeTicket::with(['assignedTickets' => function ($query) use ($employee) {
			$query->where('ticket_status', '=', 'open')->select('id', 'subject', 'ticket_code', 'ticket_status');
		},])
			->where('employee_id', $employee->id)->get();

		//$assigned_tickets_count = $assigned_tickets->count();
		$assigned_tickets_count = 0;
		foreach ($assigned_tickets as $ticket) {
			if (count($ticket->assignedTickets) != 0) {
				$assigned_tickets_count++;
			}
		}



		//checking if emoloyee has attendance on current day
		$employee_attendance = Attendance::where('attendance_date', now()->format('Y-m-d'))
			->where('employee_id', $employee->id)->orderBy('id', 'desc')->first() ?? null;

		//IP Check

		$ip_setting = IpSetting::get();

		if (count($ip_setting) == 0) {
			$ipCheck =  false;
		} else {
			foreach ($ip_setting as $key => $value) {
				$db_ip = $this->getIp($value->ip_address);

				$client_ip = $this->getIp($request->ip());

				if ($db_ip == $client_ip) {
					$ipCheck =  true;
					break;
				} else {
					$ipCheck =  false;
				}
			}
		}

		$birthday_employee = $employee;
		$celebrationData = null;
		$departmentCelebrations = ['all' => [], 'total_count' => 0];
		if ($employee) {
			$employee->loadMissing(['department:id,department_name', 'designation:id,designation_name', 'namePrefix']);
			$celebrationData = $this->celebrationService->getCelebrationForEmployee($employee);
			$departmentCelebrations = $this->celebrationService->getDepartmentCelebrationsToday($employee->department_id, null, $employee->id);
		}
		$showBirthdayPopup = !empty($celebrationData);

		return view('dashboard.employee_dashboard', compact(
			'celebrationData',
			'showBirthdayPopup',
			'birthday_employee',
			'user',
			'employee',
			'employee_attendance',
			'shift_in',
			'shift_out',
			'shift_name',
			'announcements',
			'announcement_types',
			'total_announcements_count',
			'employee_award_count',
			'holidays',
			'leave_types',
			'travel_types',
			// 'assigned_projects',
			// 'assigned_projects_count',
			// 'assigned_tasks',
			// 'assigned_tasks_count',
			'assigned_tickets',
			'assigned_tickets_count',
			'ipCheck',
			'departmentCelebrations'
		));
	}



	public function clientDashboard()
	{
		// return 1;
		// Auth::logout();
		// return redirect()->back();

		$user = auth()->user();

		/**
			 * ============================================
			 * RUN ONLY ON YEAR CHANGE (ONLY ONCE PER YEAR)
			 * ============================================
			 */

			$today = Carbon::today();

			/**
			 * CURRENT YEAR
			 */
			$currentYear = $today->year;

			/**
			 * GET LAST EXECUTED YEAR
			 */
			$alreadyExecutedYear = DB::table('settings')
				->where('key', 'leave_remaining_reset_year')
				->value('value');

			/**
			 * ============================================
			 * IF YEAR CHANGED THEN RUN COMMAND
			 * ============================================
			 */

			if ($alreadyExecutedYear != $currentYear) {

				/**
				 * RUN COMMANDS
				 */
				Artisan::call('leave:reset');
				Artisan::call('leave:reset-raw');

				/**
				 * SAVE CURRENT EXECUTED YEAR
				 */
				DB::table('settings')->updateOrInsert(
					[
						'key' => 'leave_remaining_reset_year'
					],
					[
						'value' => $currentYear
					]
				);
			}

			/**
			 * ============================================
			 * DASHBOARD DATA
			 * ============================================
			 */

		$client = Client::with('invoices', 'projects')->findOrFail($user->id);

		$paid_invoices = $client->invoices->where('status', 1);

		$paid_invoice_count = $paid_invoices->count();

		$unpaid_invoices = $client->invoices->where('status', 0);

		$unpaid_invoice_count = $unpaid_invoices->count();

		$completed_project_count = $client->projects->where('project_status', 'completed')->count();

		$in_progress_project_count = $client->projects->where('project_status', 'in_progress')->count();

		$invoice_paid_amount_raw = $paid_invoices->sum('grand_total');

		$invoice_unpaid_amount_raw = $unpaid_invoices->sum('grand_total');

		if (config('variable.currency_format') == 'suffix') {
			$invoice_paid_amount = $invoice_paid_amount_raw . config('variable.currency');
			$invoice_unpaid_amount = $invoice_unpaid_amount_raw . config('variable.currency');
		} else {
			$invoice_paid_amount = config('variable.currency') . $invoice_paid_amount_raw;
			$invoice_unpaid_amount = config('variable.currency') . $invoice_unpaid_amount_raw;
		}


		return view('dashboard.client_dashboard', compact(
			'user',
			'client',
			'paid_invoice_count',
			'unpaid_invoice_count',
			'completed_project_count',
			'in_progress_project_count',
			'invoice_paid_amount',
			'invoice_unpaid_amount'
		));
	}

	public function clientProfile()
	{
		$user = auth()->user();
		if ($user->role_users_id == 3) {
			return view('profile.client_profile', compact('user'));
		}

		return redirect('profile');
	}


	public function getStatusesByEmployeeType(Request $request)
	{
		$employeeTypeId = $request->employee_type_id;

		$query = DB::table('statuses');
		if (!empty($employeeTypeId)) {
			$query->where('employee_type_id', $employeeTypeId);
		}

		$statuses = $query->select('id', 'status_title')->get();

		return response()->json($statuses);
	}
	public function getDepartmentsByCollege(Request $request)
	{
		$college_id = $request->input('college_id');

		// Fetch departments based on college_id
		$departments = Department::where('college_id', $college_id)->get();

		// Return departments as a JSON response
		return response()->json(['departments' => $departments]);
	}


	public function college_admin_dashboard()
	{
			/**
			 * ============================================
			 * RUN ONLY ON YEAR CHANGE (ONLY ONCE PER YEAR)
			 * ============================================
			 */

			$today = Carbon::today();

			/**
			 * CURRENT YEAR
			 */
			$currentYear = $today->year;

			/**
			 * GET LAST EXECUTED YEAR
			 */
			$alreadyExecutedYear = DB::table('settings')
				->where('key', 'leave_remaining_reset_year')
				->value('value');

			/**
			 * ============================================
			 * IF YEAR CHANGED THEN RUN COMMAND
			 * ============================================
			 */

			if ($alreadyExecutedYear != $currentYear) {

				/**
				 * RUN COMMANDS
				 */
				Artisan::call('leave:reset');
				Artisan::call('leave:reset-raw');

				/**
				 * SAVE CURRENT EXECUTED YEAR
				 */
				DB::table('settings')->updateOrInsert(
					[
						'key' => 'leave_remaining_reset_year'
					],
					[
						'value' => $currentYear
					]
				);
			}

			/**
			 * ============================================
			 * DASHBOARD DATA
			 * ============================================
			 */

		$employees = Employee::with(['department:id,department_name', 'designation:id,designation_name', 'namePrefix', 'college:id,name'])
			->select('id', 'prefix_id', 'college_id', 'first_name', 'last_name', 'email', 'department_id', 'designation_id', 'is_active', 'created_at')
			->where('is_active', 1)
			->whereIn('college_id', explode(',', auth()->user()->college_id))
			->get();

		$departments = $employees->groupBy('department_id');


		$dept_count_array = [];
		$dept_name_array = [];
		$dept_bgcolor_array = [];
		$dept_hover_bgcolor_array = [];

		mt_srand(127);
		if ($departments) {
			foreach ($departments as $key => $dept) {
				$r = mt_rand(0, 255);
				$g = mt_rand(0, 255);
				$b = mt_rand(0, 255);
				$dept_bgcolor_array[] = 'rgba(' . $r . ',' . $g . ',' . $b . ', 0.7)';
				$dept_hover_bgcolor_array[] = 'rgb(' . $r . ',' . $g . ',' . $b . ')';

				$dept_count_array[] = $dept->count();
				if ($key == null) {
					$dept_name_array[] = __('No Department');
				} else {
					$dept_name_array[] = $dept->first()->department->department_name;
				}
			}
		}


		$designations = $employees->groupBy('designation_id');

		$desig_count_array = [];
		$desig_name_array = [];
		$desig_bgcolor_array = [];
		$desig_hover_bgcolor_array = [];
		mt_srand(200);
		if ($designations) {
			foreach ($designations as $key => $desig) {
				$r = mt_rand(0, 255);
				$g = mt_rand(0, 255);
				$b = mt_rand(0, 255);
				$desig_bgcolor_array[] = 'rgba(' . $r . ',' . $g . ',' . $b . ', 0.7)';
				$desig_hover_bgcolor_array[] = 'rgb(' . $r . ',' . $g . ',' . $b . ')';
				$desig_count_array[] = $desig->count();
				if ($key == null) {
					$desig_name_array[] = __('No Designation');
				} else {
					$desig_name_array[] = $desig->first()->designation->designation_name;
				}
			}
		}

		$announcements = Announcement::where('start_date', '<=', now()->format('Y-m-d'))
			->where('end_date', '>=', now()->format('Y-m-d'))->where('college_id', explode(',', auth()->user()->college_id))->get();

		$ticket_count = SupportTicket::where('ticket_status', 'open')->where('company_id', explode(',', auth()->user()->college_id))->count();

		$college_ids = explode(',', auth()->user()->college_id ?? '');
		$total_departments_count = department::whereIn('college_id', $college_ids)->where('status', 'Active')->count();
		if ($total_departments_count === 0) {
			$total_departments_count = department::whereIn('college_id', $college_ids)->count();
		}

		$celebrationData = null;
		if (Auth::check()) {
			$authEmployee = Auth::user()->employee ?: Employee::find(Auth::id());
			if ($authEmployee) {
				$authEmployee->loadMissing(['department:id,department_name', 'designation:id,designation_name', 'namePrefix']);
			}
			$celebrationData = $this->celebrationService->getCelebrationForEmployee($authEmployee);
		}
		$todayCelebrations = $this->celebrationService->getOrganizationCelebrationsToday(null, auth()->user()->college_id);
		$tenureData = $this->getUpcomingTenureData(auth()->user()->college_id);

		return view('dashboard.college_admin_dashboard', compact(
			'employees',
			'dept_count_array',
			'dept_name_array',
			'dept_bgcolor_array',
			'dept_hover_bgcolor_array',
			'desig_count_array',
			'desig_name_array',
			'desig_bgcolor_array',
			'desig_hover_bgcolor_array',
			'announcements',
			'ticket_count',
			'total_departments_count',
			'celebrationData',
			'todayCelebrations',
			'tenureData'
		));

	}

	/**
	 * Get Today & Top 3 Upcoming Retirements for Dashboard (Permanent Staff)
	 */
	public function getUpcomingTenureData($collegeIds = null)
	{
		$today = Carbon::today()->format('Y-m-d');

		$permanentStatusIds = DB::table('statuses')
			->where(function ($q) {
				$q->where('status_title', 'LIKE', '%permanent%')
				  ->orWhere('status_title', 'LIKE', '%regular%')
				  ->orWhere('status_title', 'LIKE', '%pension%')
				  ->orWhere('status_title', 'LIKE', '%deputation%');
			})
			->pluck('id')
			->toArray();

		// Permanent Retirements (Today + Top 3 Upcoming)
		$retirementsBaseQuery = Employee::with([
			'namePrefix:id,prefix_name',
			'user:id,profile_photo,username',
			'college:id,name',
			'department:id,department_name',
			'designation:id,designation_name',
			'status:id,status_title'
		])
		->where('is_active', 1)
		->whereNotNull('exit_date')
		->where('exit_date', '!=', '')
		->where('exit_date', '!=', '0000-00-00')
		->where('exit_date', '>=', $today)
		->where(function ($q) use ($permanentStatusIds) {
			$q->whereIn('status_id', $permanentStatusIds)
			  ->orWhereNull('status_id');
		});

		if (!empty($collegeIds)) {
			$cIds = is_array($collegeIds) ? $collegeIds : explode(',', (string)$collegeIds);
			$retirementsBaseQuery->whereIn('college_id', array_filter($cIds));
		}

		$todayRetirements = (clone $retirementsBaseQuery)
			->where('exit_date', $today)
			->orderBy('exit_date', 'asc')
			->get();

		$upcomingRetirements = (clone $retirementsBaseQuery)
			->where('exit_date', '>', $today)
			->orderBy('exit_date', 'asc')
			->take(3)
			->get();

		$combinedRetirements = $todayRetirements->merge($upcomingRetirements);

		// Format collection for dashboard widget
		$allTenures = collect();

		foreach ($combinedRetirements as $e) {
			$rawDate = $e->getAttributes()['exit_date'] ?? $e->exit_date;
			try {
				$carbon = Carbon::parse($rawDate);
			} catch (\Throwable $ex) {
				continue;
			}
			$diff = (int) Carbon::today()->diffInDays($carbon, false);
			$allTenures->push((object)[
				'employee' => $e,
				'type' => 'retirement',
				'type_label' => 'Retirement',
				'badge_color' => '#F59E0B',
				'icon' => 'fa fa-flag',
				'status_title' => $e->status->status_title ?? 'Permanent',
				'formatted_date' => $carbon->format('d/m/Y'),
				'raw_date' => $rawDate,
				'days_left' => $diff,
				'is_today' => ($diff === 0),
			]);
		}

		$sortedTenures = $allTenures->sortBy('raw_date')->values();

		return [
			'tenures' => $sortedTenures,
			'retirements' => $combinedRetirements,
			'today_count' => $sortedTenures->where('is_today', true)->count(),
			'upcoming_count' => $sortedTenures->where('is_today', false)->count(),
			'total_count' => $sortedTenures->count(),
			'retire_count' => $sortedTenures->count(),
			'term_count' => 0,
		];
	}
}
