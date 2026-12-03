<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Employee;
use App\Models\EmployeeLeaveTypeDetail;
use App\Models\Payslip;
use Barryvdh\DomPDF\Facade\Pdf as PDF;
use App\Http\traits\MonthlyWorkedHours;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;

class PayslipController extends Controller
{

    use MonthlyWorkedHours;

    public function index(Request $request)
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

        $isPrivileged = in_array((int) auth()->user()->role_users_id, [1, 3], true);
        $hasDateParams = $request->has('filter_month_year') || $request->has('filter_month_year_to');

        if (empty($selected_date) && !empty($selected_date_to)) {
            $selected_date = $selected_date_to;
        } elseif (!empty($selected_date) && empty($selected_date_to)) {
            $selected_date_to = $selected_date;
        } elseif (empty($selected_date) && empty($selected_date_to) && $isPrivileged && !$hasDateParams) {
            $selected_date = now()->format('F Y');
            $selected_date_to = now()->format('F Y');
        }

        if (request()->ajax()) {
            $hasEmployee = !empty($request->filter_employee) && $request->filter_employee !== '0';
            $hasCompany = !empty($request->filter_company) && $request->filter_company !== '0';

            $query = Payslip::leftJoin('employees', 'payslips.employee_id', '=', 'employees.id')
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
                    'employee_bank_accounts.branch_country'
                );

            if (!empty($selected_date) && !empty($selected_date_to)) {
                $query->whereRaw("STR_TO_DATE(REPLACE(payslips.month_year, '-', ' '), '%M %Y') >= STR_TO_DATE(?, '%M %Y')", [$selected_date])
                      ->whereRaw("STR_TO_DATE(REPLACE(payslips.month_year, '-', ' '), '%M %Y') <= STR_TO_DATE(?, '%M %Y')", [$selected_date_to]);
            }

            if (!$isPrivileged) {
                // Regular employees see their own payslips (both generated and closed)
                $query->where('payslips.employee_id', auth()->user()->id);
            } elseif ($hasEmployee) {
                $query->where('payslips.employee_id', $request->filter_employee);
            } elseif ($hasCompany) {
                $query->where('employees.college_id', $request->filter_company);
            } elseif (auth()->user()->role_users_id == 3 && !empty(auth()->user()->college_id)) {
                $allowedColleges = array_map('trim', explode(',', (string)auth()->user()->college_id));
                $query->whereIn('employees.college_id', $allowedColleges);
            }

            $payslips = $query->orderByDesc('payslips.id')->get();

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
                        if (is_array($allowances)) {
                            foreach ($allowances as $allowance) {
                                if (isset($allowance['allowance_title']) && strtolower($allowance['allowance_title']) === 'da') {
                                    $da = number_format($allowance['calculated_amount']);
                                }
                            }
                        }
                    }

                    return "Basic: ₹$basic<br>DA: ₹$da<br>Gross: ₹$gross<br>Deductions: ₹$deductions<br>Net: ₹$net";
                })
                ->addColumn('month_year', function ($payslip) {
                    $badge = $payslip->is_closed == 1
                        ? '<span class="badge badge-success" style="background:#10B981; color:#fff; font-size:10px; padding:2px 7px; border-radius:4px; font-weight:600; display:inline-block; margin-top:3px;">Closed</span>'
                        : '<span class="badge badge-warning" style="background:#F59E0B; color:#fff; font-size:10px; padding:2px 7px; border-radius:4px; font-weight:600; display:inline-block; margin-top:3px;">Generated</span>';
                    return $payslip->month_year . '<br>' . $badge;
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
                ->rawColumns(['salary_details', 'month_year', 'action']) // allow HTML rendering
                ->make(true);
        }

        return view('salary.payslip.index', compact('companies'));
    }




    public function show($payslip_key)
    {
        // Find payslip by key
        // $payslip = Payslip::where('id', $payslip_key)->firstOrFail();




        $payslipQuery = Payslip::leftJoin('employees', 'payslips.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', DB::raw('COALESCE(employees.department_id, payslips.department_id)'), '=', 'departments.id')
            ->leftJoin('colleges', DB::raw('COALESCE(employees.college_id, payslips.college_id)'), '=', 'colleges.id')
            ->leftJoin('locations', 'colleges.location_id', '=', 'locations.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'payslips.employee_id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->leftJoin('employee_gpf', 'employees.id', '=', 'employee_gpf.employee_id')
            ->leftJoin('employee_nps', 'employees.id', '=', 'employee_nps.employee_id')

            ->select(
                'payslips.*',
                'employees.first_name',
                'employees.last_name',
                'employees.adhar_number',
                'employees.pan_number',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.id as resolved_college_id',
                'colleges.name as college_name',
                'colleges.location as college_location',
                'locations.location_name as college_location_name',
                'locations.address1 as college_address1',
                'locations.city as college_city',
                'locations.state as college_state',
                'locations.zip as college_zip',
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

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'employee_gpf.Employee_contribution as employee_contribution_gpf',
                'employee_nps.Employee_contribution as Employee_contribution_nps',
                'employee_nps.Employer_contribution as Employer_contribution_nps',

                'employee_gpf.acc_no_gpf as acc_no_gpf',
                'employee_nps.acc_no as nps_acc_no',
                'employees.joining_date as joining_date_employee',
            )
            ->where('payslips.id', $payslip_key)
            ->orderByDesc('salary_basics.id');

        if (auth()->user()->role_users_id != 1 && auth()->user()->role_users_id != 3) {
            $payslipQuery->where('payslips.employee_id', auth()->user()->id);
        }

        $payslips = $payslipQuery->first();

        if (!$payslips) {
            abort(404, 'Payslip not found');
        }

        // dd($payslips);

        $allowances = json_decode($payslips->allowances, true);
        $special_allowence = json_decode($payslips->special_allowence, true);
        $deductions = json_decode($payslips->deductions, true);
        $total_college_donation = json_decode($payslips->total_college_donation, true);
        $special_deduction = json_decode($payslips->special_deduction, true);
        $special_donation = json_decode($payslips->special_donation, true);
        $recovery = json_decode($payslips->recovery, true);


        // dd($recovery);
        

        $netInWords = $this->convertToIndianCurrency($payslips->net_salary);

        $workingDays = 0;
        $totalDaysInMonth = 0;
        try {
            $normalizedMonth = $this->parseMonthYearFilter($payslips->month_year);
            $parsedMonth = $normalizedMonth
                ? \Carbon\Carbon::createFromFormat('F Y', $normalizedMonth)
                : \Carbon\Carbon::parse(str_replace('-', ' ', $payslips->month_year));
            $workingDaysInfo = app(PayrollController::class)->resolveWorkingDaysInfo(
                (int) $payslips->employee_id,
                (int) $parsedMonth->month,
                (int) $parsedMonth->year,
                $payslips->nature_of_employment ?? null,
                $payslips->status_id ?? null
            );
            $workingDays = $workingDaysInfo['working_days'];
            $totalDaysInMonth = $workingDaysInfo['total_days'];
        } catch (\Throwable $e) {
            $workingDays = 0;
            $totalDaysInMonth = 0;
        }

        return view('salary.payslip.show', compact(
            'payslips',
            'allowances',
            'special_allowence',
            'deductions',
            'total_college_donation',
            'special_deduction',
            'special_donation',
            'recovery',
            'netInWords',
            'workingDays',
            'totalDaysInMonth',
        ));
    }


    public function delete(Payslip $payslip)
    {
        if ($payslip->exists) {
            $payslip->delete();

            return response()->json(['success' => __('Payslip Deleted successfully')]);
        }
        return response()->json(['error' => 'Operation Unsuccessful']);
    }


    private function convertToIndianCurrency($number)
    {
        $number = floatval(str_replace(',', '', $number)); // clean input
        $no = floor($number);
        $decimal = round(($number - $no) * 100); // Get paise

        $digits = [
            '',
            'One',
            'Two',
            'Three',
            'Four',
            'Five',
            'Six',
            'Seven',
            'Eight',
            'Nine',
            'Ten',
            'Eleven',
            'Twelve',
            'Thirteen',
            'Fourteen',
            'Fifteen',
            'Sixteen',
            'Seventeen',
            'Eighteen',
            'Nineteen'
        ];
        $tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        $units = ['', 'Thousand', 'Lakh', 'Crore'];

        $str = [];
        $i = 0;

        // First group: last 3 digits
        if ($no > 0) {
            $number_part = $no % 1000;
            $no = (int)($no / 1000);

            if ($number_part > 0) {
                $str[] = $this->numberToWords($number_part, $digits, $tens) . ' ' . $units[$i];
            }
            $i++;
        }

        // Next groups: 2 digits each
        while ($no > 0 && $i < count($units)) {
            $number_part = $no % 100;
            $no = (int)($no / 100);

            if ($number_part > 0) {
                $str[] =  $this->numberToWords($number_part, $digits, $tens) . ' ' . $units[$i];
            }
            $i++;
        }

        $rupees = trim(implode(' ', array_reverse($str)));
        $paise = ($decimal > 0) ? " and $decimal/100 Paise" : '';

        return $rupees ? $rupees . ' Rupees' . $paise : 'Zero Rupees';
    }

    // Helper function to convert number < 1000 to words
    private function numberToWords($num, $digits, $tens)
    {
        $words = '';
        if ($num > 99) {
            $words .= $digits[(int)($num / 100)] . ' Hundred ';
            $num %= 100;
        }
        if ($num > 0) {
            if ($num < 20) {
                $words .= $digits[$num];
            } else {
                $words .= $tens[(int)($num / 10)] . ' ' . $digits[$num % 10];
            }
        }
        return trim($words);
    }














    // public function printPdf(Payslip $payslip)
    // {
    //     $month_year = $payslip->month_year;
    //     $first_date = date('Y-m-d', strtotime('first day of ' . $month_year));
    //     $last_date  = date('Y-m-d', strtotime('last day of ' . $month_year));

    //     $employee = Employee::with([
    //         'user:id,username',
    //         'college.Location.country',
    //         'department:id,department_name',
    //         'designation:id,designation_name',
    //         'employeeAttendance' => function ($query) use ($first_date, $last_date) {
    //             $query->whereBetween('attendance_date', [$first_date, $last_date]);
    //         }
    //     ])
    //         ->select('id', 'first_name', 'last_name', 'joining_date', 'contact_no', 'college_id', 'department_id', 'designation_id', 'payslip_type', 'pension_amount')
    //         ->where('id', $payslip->employee_id)->first()->toArray();


    //     // return $payslip->pension_amount;

    //     $total_minutes = 0;
    //     $total_hours = $payslip->hours_worked; //correction
    //     sscanf($total_hours, '%d:%d', $hour, $min);
    //     //converting in minute
    //     $total_minutes += $hour * 60 + $min;
    //     $amount_hours = ($payslip->basic_salary / 60) * $total_minutes;
    //     $employee['hours_amount'] = $amount_hours;
    //     $employee['pension_amount'] = $payslip->pension_amount;

    //     PDF::setOptions(['dpi' => 150, 'defaultFont' => 'sans-serif', 'tempDir' => storage_path('temp')]);
    //     $pdf = PDF::loadView('salary.payslip.pdf', $payslip->toArray(), $employee);
    //     return $pdf->stream();
    // }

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
}
