<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeType;
use App\Http\traits\TotalSalaryTrait;
use App\Models\Payslip;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Http\traits\MonthlyWorkedHours;
use App\Models\SalaryBasic;
use App\Models\College;
use App\Models\EmployeeNPS;
use App\Models\EmployeeGPF;
use Carbon\Carbon;

class PayrollController extends Controller
{
	use TotalSalaryTrait;
	use MonthlyWorkedHours;

	public function index(Request $request)
	{
		// Fetch colleges and employees
		$logged_user = auth()->user();
		$colleges = College::all();
		$employees = Employee::all();
		$employeeTypes = DB::table('employee_types')->select('id', 'name')->get();
		// dd($employeeTypes);
		// $payslips = Payslip::all();
		// $payslips = Payslip::with('employee')->get()
		$employees = Employee::with(['designation'])->get();
		$payslips = Payslip::with(['employee.designation'])->get(); // if you're using payslip to loop

		;

		$selected_date = empty($request->filter_month_year) ? now()->format('F-Y') : $request->filter_month_year;
		$first_date = date('Y-m-d', strtotime('first day of ' . $selected_date));
		$last_date = date('Y-m-d', strtotime('last day of ' . $selected_date));

		if ($logged_user->can('view-paylist')) {
			if (request()->ajax()) {
				// Filter logic for employees
				$paid_employees = Payslip::where('month_year', $selected_date)->pluck('employee_id');
				$salary_basic_employees = SalaryBasic::where('first_date', '<=', $first_date)->distinct()->pluck('employee_id');

				if (!empty($request->filter_college && $request->filter_department)) {
					$employees = Employee::with([/* relationships */])
						->where('company_id', $request->filter_college)
						->where('department_id', $request->filter_department)
						->where('is_active', 1)
						->where('exit_date', NULL)
						->get();
				} else {
					$employees = Employee::with([/* relationships */])
						->where('is_active', 1)
						->where('exit_date', NULL)
						->get();
				}
			}

			return view('salary.pay_list.index', compact('colleges', 'employees', 'employeeTypes', 'payslips'));
		}

		return abort('403', __('You are not authorized'));
	}



	public function getEmployeeStatuses(Request $request)
	{
		$employeeTypeId = $request->employee_type_id;

		$statuses = DB::table('statuses')
			->where('employee_type_id', $employeeTypeId)
			->select('id', 'status_title')
			->get();

		return response()->json($statuses);
	}

	public function value(Request $request)
	{
		// dd($request->all());
		$monthYear = $request->month_year;
		$date = \Carbon\Carbon::createFromFormat('F Y', $monthYear);
		$formattedDate = $date->format('Y-m');

		$employee = Employee::where('employee_type_id', $request->employee_type_id)
			->where('status_id', $request->status_id)
			->with('designation', 'department.college')
			->get();

		//dd($employee);

		if (!$employee) {
			return response()->json(['error' => 'No employee found'], 404);
		}

		// Check if salary already generated for any of the employees
		$formattedMonthYear = $date->format('Y-m');
		$existingSalaries = DB::table('payslips')
			->whereIn('employee_id', $employee->pluck('id'))
			->whereMonth('month_year', $formattedMonthYear)
			->pluck('employee_id');

		if ($existingSalaries->count()) {
			return response()->json([
				'error' => 'Salary already generated for some employees for ' . $monthYear,
				'employee_id' => $existingSalaries
			], 409);
		}

		$employeeData = [];

		foreach ($employee as $employe) {
            
            $emp_id=$employe->id;
            
    		$attendance = DB::table('attendances')
                ->where('employee_id', $emp_id)
                ->whereMonth('attendance_date', $date->month)
                ->whereYear('attendance_date', $date->year)
                ->orderByDesc('attendance_date') // instead of latest()
                ->first();
            
            if (!$attendance || $attendance->Is_checked !== '1') {
                // Skip this employee and continue with the next
                continue;
            }

			$department_idd = $employe->department_id;
			$college_idd = $employe->department?->college_id;
			// Basic Salary
			$basic_salary = DB::table('salary_basics')
				->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
				->select('salary_basics.*', 'gradepayvalues.gradepayvalue_name')
				->where('salary_basics.employee_id', $emp_id)
				->first();

			$basic_salary_value = $basic_salary ? $basic_salary->gradepayvalue_name : 0;
			$payslip_type = $basic_salary ? $basic_salary->payslip_type : 'N/A';
			$gradepay_value = $basic_salary ? $basic_salary->gradepayvalue_name : 'N/A';

			// Salary Allowances
			$salary_allowances = DB::table('salary_allowances')
				->where('employee_id', $emp_id)
				->select('id', 'employee_id', 'allowance_title', 'allowance_type', 'allowance_amount')
				->get();

			// Fetch Salary Deductions
			$salary_deduction = DB::table('salary_deductions')
				->join('deduction', 'salary_deductions.deduction_title', '=', 'deduction.id')
				->where('salary_deductions.employee_id', $emp_id)
				->select('salary_deductions.*', 'deduction.name')
				->get();

			// Fetch College Donation
			$salary_college_donation = DB::table('salary_college_donations')
				->join('college_donation', 'salary_college_donations.college_donation_title', '=', 'college_donation.id')
				->where('salary_college_donations.employee_id', $emp_id)
				->select(
					'salary_college_donations.college_donation_amount',
					'college_donation.college_tittle as college_donation_title',
					'salary_college_donations.college_donation_type',
					'salary_college_donations.employee_id'
				)
				->get();

			// dd($salary_college_donation);

			// Fetch Special Donation
			$special_donation_salary = DB::table('salary_donation')
				->where('employee_id', $emp_id)
				->join('donation', 'salary_donation.donation_title', '=', 'donation.id')
				->select(
					'donation.name as donation_title',
					'salary_donation.donation_type',
					'salary_donation.donation_amount',
					'salary_donation.month_year',
				)
				->get();


			// dd($special_donation_salary);


			// Fetch Special Allowance
			$special_allowence_salary = DB::table('special_allowence_salary')
				->where('employee_id', $emp_id)
				->join('special_allowence', 'special_allowence_salary.special_allowence_title', '=', 'special_allowence.id')
				->select(
					'special_allowence_salary.*',
					'special_allowence.name as special_allowence_title'
				)
				->get();

			// dd($special_allowence_salary);

			// Fetch Special Deduction
			$special_deduction_salary = DB::table('special_salary_deduction')
				->where('employee_id', $emp_id)
				->join('special_deduction', 'special_salary_deduction.special_salary_deduction_title', '=', 'special_deduction.id')
				->select(
					'special_salary_deduction.*',
					'special_deduction.name as special_salary_deduction_title'
				)
				->get();

			// dd($special_deduction_salary);

			// Fetch GPF Contribution
			$gpf_contribution = DB::table('employee_gpf')
				->where('employee_id', $emp_id)
				->select('id', 'acc_no_gpf', 'select_date_gpf', 'Employee_contribution', 'status')
				->get();

			// Recovery
			$recovery_salary = DB::table('recovery_salary')
				->join('recovery', 'recovery_salary.recovery_title', '=', 'recovery.id')
				->where('recovery_salary.employee_id', $emp_id)
				->select(
					'recovery_salary.id',
					'recovery_salary.month_from',
					'recovery_salary.month_to',
					'recovery.name as recovery_title', // <-- gets the actual title
					'recovery_salary.recovery_type',
					'recovery_salary.recovery_amount'
				)
				->get();
			// dd($recovery_salary);


			// Pension Scheme 
			$results_nps_gpf = [];
            //dd($employee);
			foreach ($employee as $employe_pension) {
			    
				$employeeId = $employe_pension['id'];
				$type = '';
				$dob = $employe_pension['joining_date'];
                $year = \Carbon\Carbon::parse($dob)->year;
                $gpf_value=null;
                
                $emp_basic_salary = DB::table('salary_basics')
        				->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
        				->select('salary_basics.*', 'gradepayvalues.gradepayvalue_name')
        				->where('salary_basics.employee_id', $employeeId)
        				->first();

			    $emp_basic_salary_value = $emp_basic_salary ? $emp_basic_salary->gradepayvalue_name : 0;
			
                if($year <= 2005){
                    $type = 'GPF';
                    // GPF (only Active)
    				$gpf_data = DB::table('employee_gpf')
    					->where('employee_id', $employeeId)
    					->where('status', 'Active')
    					->first();
    					
    				// Prepare GPF value
				    $gpf_value = $gpf_data ?: 0;
				    
                } else {
                    $type = 'NPS';
                    // NPS
    				$nps_data = DB::table('employee_nps')
    					->where('employee_id', $employeeId)
    					->first();
    				
    				// Prepare NPS values
    				if ($nps_data) {
    					$employee_contribution = $nps_data->Employee_contribution;
    					$employer_contribution = $nps_data->Employer_contribution;
                        $da53=($emp_basic_salary_value*53)/100;
    					$total_salary = $emp_basic_salary_value+$da53; // since Employee is 10%
                        
    					$employee_percent = round((($employee_contribution * $total_salary) / 100),0);
    					$employer_percent = round((($employer_contribution * $total_salary) / 100),0);
    				} else {
    					$employee_contribution = 0;
    					$employer_contribution = 0;
    					$employee_percent = 0;
    					$employer_percent = 0;
    				}
                }

				$results_nps_gpf[] = [
					'employee_id' => $employeeId,
					'type' => $type,
					'gpf_data' => $gpf_value,
					'nps_data' => $nps_data ?: 0,
					'nps_employee_contribution' => $employee_percent,
					'nps_employer_contribution' => $employer_percent,
				];
			}

			// dd($results_nps_gpf);

			// Goverment Vehicle Alloted
			$results_goverment_varical_allowted = [];

			foreach ($employee as $employe) {
				if ($employe->goverment_varical_allowted === 'Yes') {
					// Yes hai to related entries get karo
					$goverment_varical_allowted = DB::table('goverment_varical_allowted')
						->where('employee_id', $emp_id)
						->where('status', 'Active') // 👈 Sirf Active wale
						->get();

					$results_goverment_varical_allowted[$emp_id] = $goverment_varical_allowted;
				} else {
					// No hai to 0 store karo
					$results_goverment_varical_allowted[$emp_id] = 0;
				}
			}

			// Dump and die to check results
			// dd($results_goverment_varical_allowted);


			// Final employee record
			$employeeData[] = [
				'employee_id' => $emp_id,
				'employee_type_id' => $employe->employee_type_id,
				'status_id' => $employe->status_id,
				'employee_name' => $employe->first_name,
				'designation_name' => optional($employe->designation)->designation_name,
				'department_name' => optional($employe->department)->department_name,
				'basic_salary' => $basic_salary_value,
				'payslip_type' => $payslip_type,
				'allowances' => $salary_allowances,
				'deductions' => $salary_deduction,
				'college_donations' => $salary_college_donation,
				'special_donation_salary' => $special_donation_salary,
				'gpf_contributions' => $gpf_contribution,
				'recovery_salary' => $recovery_salary,
				'results_nps_gpf' => $results_nps_gpf,
				'special_allowence_salary' => $special_allowence_salary,
				'special_deduction_salary' => $special_deduction_salary,
				'employee' => $employe,
				'department_id' => $department_idd,
				'college_id' => $college_idd,
			];
		}
		
		return $this->payslipstore($employee, $monthYear, $employeeData);
	}

	function parseMonthYear($slug)
	{
		$dateStr = str_replace('_', ' ', $slug);
		$formats = ['M Y', 'F Y']; // Short and full month formats

		foreach ($formats as $format) {
			try {
				return Carbon::createFromFormat($format, ucwords($dateStr));
			} catch (\Exception $e) {
				continue;
			}
		}

		throw new \Exception("Invalid date format: " . $slug);
	}

	public function payslipstore($employee, $monthYear, $employeeData)
	{
		$combinedData = [
			'employee' => $employee,
			'month_year' => $monthYear,
			'employee_data' => json_encode($employeeData)
		];

		// dd($combinedData);

		$decodedEmployees = json_decode($combinedData['employee_data'], true);
		// dd(json_last_error_msg(), $decodedEmployees);'


		$payslips = [];

		foreach ($decodedEmployees as $employeeData) {
			
			//allAllowances

			$allAllowances = [];
			$total_allowance = 0;
			$basic_salary = $employeeData['basic_salary'] ?? 0;

			if (!empty($employeeData['allowances'])) {
				foreach ($employeeData['allowances'] as $allowance) {
					$allAllowances[] = [
						'employee_id'       => $employeeData['employee_id'],
						'allowance_title'   => $allowance['allowance_title'] ?? ($allowance->title ?? ''),
						'allowance_type'   => $allowance['allowance_type'] ?? ($allowance->type ?? ''),
						'allowance_amount'  => (float)($allowance['allowance_amount'] ?? ($allowance->amount ?? 0)),
					];
				}
			}

			// Step 2: Loop through $allAllowances to calculate total
			if (!empty($allAllowances)) {
				foreach ($allAllowances as $key => $allowance) {
					$type = $allowance['allowance_type'] ?? 'sds';
					$amount = (float)($allowance['allowance_amount'] ?? 0);
					if ($type === 'Fixed') {
						$calculated = $amount;
					} elseif ($type === 'Percentage') {
						$calculated = ($basic_salary * $amount) / 100;
					} else {
						$calculated = 0;
					}
					// Add to total
					$total_allowance += $calculated;
					// Store calculated value
					$allAllowances[$key]['calculated_amount'] = $calculated;
				}
			}

			// Deductions
			$allDeductions = [];
			$basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

			if (!empty($employeeData['deductions'])) {
				foreach ($employeeData['deductions'] as $deduction) {
					$amount = (float)($deduction['deduction_amount'] ?? 0);
					$type = $deduction['deduction_type'] ?? '';

					if ($type === 'Percentage') {
						$deductionAmount = ($basicSalary * $amount) / 100;
					} else {
						$deductionAmount = $amount;
					}

					$allDeductions[] = [
						'employee_id' => $employeeData['employee_id'],
						'name' => $deduction['name'],
						'deduction_title' => $deduction['deduction_title'] ?? '',
						'deduction_type' => $type,
						'deduction_amount' => $deductionAmount,
					];
				}
			}

			// college_donations
			$total_college_donation = 0;
			$college_donation_array = [];
			$basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

			if (!empty($employeeData['college_donations'])) {
				foreach ($employeeData['college_donations'] as $donation) {
					$key = Str::slug($donation['college_donation_title'], '_');
					$amount = (float)($donation['college_donation_amount'] ?? 0);
					$type = $donation['college_donation_type'] ?? 'Fixed';

					if ($type === 'Percentage') {
						$calculatedAmount = ($basicSalary * $amount) / 100;
					} else {
						$calculatedAmount = $amount;
					}
					$college_donation_array[] = [
						'employee_id' => $employeeData['employee_id'],
						'college_donation_title' => $donation['college_donation_title'] ?? '',
						'college_donation_type' => $type,
						'college_donation_amount' => $calculatedAmount,
					];
				}
			}

			// dd($college_donation_array);

			// Special Allowance
			$specialallowance_array = [];
			$basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

			if (!empty($employeeData['special_allowence_salary'])) {
				foreach ($employeeData['special_allowence_salary'] as $special_allowence) {
					$key = Str::slug($special_allowence['special_allowence_title'], '_');
					$amount = (float)($special_allowence['special_allowence_amount'] ?? 0);
					$type = $special_allowence['special_allowence_type'] ?? 'Fixed';

					if ($type === 'Percentage') {
						$calculatedAmount = ($basicSalary * $amount) / 100;
					} else {
						$calculatedAmount = $amount;
					}

					$specialallowance_array[] = [
						'employee_id' => $employeeData['employee_id'],
						'special_allowence_title' => $special_allowence['special_allowence_title'] ?? '',
						'special_allowence_type' => $type,
						'special_allowence_amount' => $calculatedAmount,
					];
				}
			}
			// dd($specialallowance_array);


			// Special Deduction
			$specialdeduction_array = [];
			$basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

			if (!empty($employeeData['special_deduction_salary'])) {
				foreach ($employeeData['special_deduction_salary'] as $special_allowence) {
					$key = Str::slug($special_allowence['special_salary_deduction_title'], '_');
					$amount = (float)($special_allowence['special_salary_deduction_amount'] ?? 0);
					$type = $special_allowence['special_salary_deduction_type'] ?? 'Fixed';

					if ($type === 'Percentage') {
						$calculatedAmount = ($basicSalary * $amount) / 100;
					} else {
						$calculatedAmount = $amount;
					}

					$specialdeduction_array[] = [
						'employee_id' => $employeeData['employee_id'],
						'special_salary_deduction_title' => $special_allowence['special_salary_deduction_title'] ?? '',
						'special_salary_deduction_type' => $type,
						'special_salary_deduction_amount' => $calculatedAmount,
					];
				}
			}
			// dd($specialdeduction_array);

			// Special Donation Salary
			$specialdonation_array = [];
			$basicSalary = isset($employeeData['basic_salary']) ? (float)$employeeData['basic_salary'] : 0;

			if (!empty($employeeData['special_donation_salary'])) {
				foreach ($employeeData['special_donation_salary'] as $special_donation) {
					$key = Str::slug($special_donation['donation_title'], '_');
					$amount = (float)($special_donation['donation_amount'] ?? 0);
					$type = $special_donation['donation_type'] ?? 'Fixed';

					if ($type === 'Percentage') {
						$calculatedAmount = ($basicSalary * $amount) / 100;
					} else {
						$calculatedAmount = $amount;
					}

					$specialdonation_array[] = [
						'employee_id' => $employeeData['employee_id'],
						'donation_title' => $special_donation['donation_title'] ?? '',
						'donation_type' => $type,
						'donation_amount' => $calculatedAmount,
					];
				}
			}

			// dd($specialdonation_array);

			// Recovery
			$recovery_salary_array = [];
			$recovery_salary_amount = 0;

			$basic_salary = $employeeData['basic_salary'] ?? 0;

			if (!empty($employeeData['recovery_salary'])) {
				foreach ($employeeData['recovery_salary'] as $recovery) {
					$type = $recovery['recovery_type'];
					$amount = 0;

					if ($type === 'Fixed') {
						$amount = floatval($recovery['recovery_amount']);
					} elseif ($type === 'Percentage') {
						$percentage = floatval($recovery['recovery_amount']);
						$amount = ($basic_salary * $percentage) / 100;
					}

					$recovery_salary_amount += $amount;

					$recovery_salary_array[] = [
						'month_from'       => Str::slug($recovery['month_from'], '_'),
						'month_to'         => Str::slug($recovery['month_to'], '_'),
						'recovery_title'   => Str::slug($recovery['recovery_title'], '_'),
						'recovery_type'    => $type,
						'recovery_amount'  => $amount,
					];
				}
			}
			// dd($recovery_salary_array);

			// Calculate months count using Carbon::createFromFormat('Y_m', ...)
			$months_count = 0;
			$start_month = '';
			$end_month = '';
			$amount_per_month = 0;

			if (!empty($recovery_salary_array)) {
				try {
					$start = Carbon::createFromFormat('Y_m', $recovery_salary_array[0]['month_from']);
					$end   = Carbon::createFromFormat('Y_m', $recovery_salary_array[0]['month_to']);

					$months_count = $start->diffInMonths($end) + 1;
					$start_month = $start->format('F Y');
					$end_month = $end->format('F Y');

					// Calculate amount per month
					if ($months_count > 0) {
						$amount_per_month = $recovery_salary_amount / $months_count;
					}
				} catch (\Exception $e) {
					$months_count = 0;
					$start_month = 'Invalid';
					$end_month = 'Invalid';
				}
			}

			// Salary calculations
			$basic_salary = (float) $employeeData['basic_salary'];
			// dd($basic_salary);

			// $total_allowance = array_sum(array_column($allAllowances, 'allowance_amount'));
			$total_allowance = array_sum(array_column($allAllowances, 'calculated_amount'));
			// dd($total_allowance);
			$gross_value = $basic_salary + $total_allowance;
			// dd($gross_value);


			$total_deduction_value = array_sum(array_column($allDeductions, 'deduction_amount'))
				+ $total_college_donation
				+ array_sum(array_column($specialdonation_array, 'donation_amount'));

			// dd($total_deduction_value);

			// Initial net salary calculation
			$net_salary = $gross_value - $total_deduction_value;
			// dd($net_salary);



			$monthly_net_salaries = [];
			$start = \Carbon\Carbon::parse($start_month);
			$end = \Carbon\Carbon::parse($end_month);
			$current = $start->copy();
			$all_months = [];

			while ($current->lte($end)) {
				$all_months[] = $current->format('Y-m');
				$current->addMonth();
			}

			foreach ($all_months as $month) {
				// Default: full net salary
				$monthly_net_salaries[$month] = $net_salary;

				// Check if recovery applies in this month
				if ($months_count > 0) {
					$recovery_start = \Carbon\Carbon::parse($start_month);
					$recovery_end = $recovery_start->copy()->addMonths($months_count - 1);
					$this_month = \Carbon\Carbon::parse($month);

					if ($this_month->betweenIncluded($recovery_start, $recovery_end)) {
						$monthly_net_salaries[$month] = $net_salary - $amount_per_month;
					}
				}
			}
			

			//  Pension Scheme
			$processedResults_pension = [];
            //dd($employeeData['results_nps_gpf']);
			if (!empty($employeeData['results_nps_gpf'])) {
				foreach ($employeeData['results_nps_gpf'] as $emp_pension) {

					//dd($emp_pension);
                    if ($emp_pension['type'] === 'NPS') {
						// NPS Calculation
						
						$npsEmployeeContribution = $emp_pension['nps_employee_contribution'];
						$npsEmployerContribution = $emp_pension['nps_employer_contribution'];

						$processedResults_pension[] = [
							'employee_id' => $emp_pension['employee_id'] ?? '',
							'type' => $emp_pension['type'],
							'gpf_data' => $result_nps_gpf['gpf_data'] ?? '',
							'nps_data' => $result_nps_gpf['nps_data'] ?? '',
							'nps_employee_contribution' => round($npsEmployeeContribution, 2),
							'nps_employer_contribution' => round($npsEmployerContribution, 2),
						];
					} elseif ($emp_pension['type'] === 'GPF') {
						// GPF as-is (no calculation)
						$processedResults_pension[] = [
							'employee_id' => $emp_pension['employee_id'] ?? '',
							'type' => $emp_pension['type'],
							'gpf_data' => $emp_pension['gpf_data'] ?? '',
							'nps_data' => $emp_pension['nps_data'] ?? '',
							'nps_employee_contribution' => $emp_pension['nps_employee_contribution'] ?? '',
							'nps_employer_contribution' => $emp_pension['nps_employer_contribution'] ?? '',
						];
					}
					
				}
			}

// 			dd($processedResults_pension);

			// Save Payslip
			$payslip = new Payslip();
			$payslip->payslip_key = Str::random(20);
			$payslip->payslip_number = mt_rand(1000000000, 9999999999);
			$payslip->employee_type_id = $employeeData['employee_type_id'];
			$payslip->employee_id = $employeeData['employee_id'];
			$payslip->month_year = $monthYear;
			$payslip->basic_salary = $basic_salary;
			$payslip->salary_type = $employeeData['payslip_type']; // salary_type use kar rahe hain
			$payslip->payment_type = $employeeData['payslip_type']; // salary_type ko hi payment_type bhi maan liya

			// allowances
			$payslip->allowances = json_encode($allAllowances);
			// Deduction
			$payslip->deductions = json_encode($allDeductions);
			$payslip->deductions_amount = $total_deduction_value;
			// College Donation
			$payslip->total_college_donation = json_encode($college_donation_array);
			// special_allowence
			$payslip->special_allowence = json_encode($specialallowance_array);
			// special_deduction
			$payslip->special_deduction = json_encode($specialdeduction_array);
			// special_donation
			$payslip->special_donation = json_encode($specialdonation_array);
			// recovery_salary
			$payslip->recovery = json_encode($recovery_salary_array);

			$payslip->net_salary = $monthly_net_salaries[$month];
			$payslip->gross_value = $gross_value;
			$payslip->recovery_salary = $recovery_salary_amount;

            
			$payslip->gpf = json_encode($processedResults_pension['gpf_data'] ?? '0');
			$payslip->nps10 = json_encode($processedResults_pension['nps_employee_contribution'] ?? '0');
			$payslip->nps14 = json_encode($processedResults_pension['nps_employer_contribution'] ?? '0');
			// $payslip->gpf = json_encode($result_nps_gpf['gpf_data']);

			// Ensure department_id and college_id are set properly
			$department = Employee::find($employeeData['employee_id'])->department;
			$college = $department ? $department->college : null;

			$payslip->department_id = $department ? $department->id : null;
			$payslip->college_id = $college ? $college->id : null;
			$payslip->save();

			$payslips[] = $payslip;
		}
		
		return redirect()->route('payroll.index')->with('success', 'Payslip stored successfully!');
		// return response()->json([
		// 	'success' => true,
		// 	'message' => 'Payslip stored successfully!',
		// 	'data' => $payslips,
		// ]);
	}
}
