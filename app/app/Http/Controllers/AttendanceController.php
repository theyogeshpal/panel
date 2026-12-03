<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\company;
use App\Models\College;
use App\Models\Employee;
use App\Models\Holiday;
use App\Models\office_shift;
use App\Imports\AttendancesImport;
use App\Imports\AttendancesImportDevice;
use Carbon\Carbon;
use DateInterval;
use DatePeriod;
use DateTime;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Maatwebsite\Excel\Facades\Excel;
use Maatwebsite\Excel\Validators\ValidationException;

use App\Http\traits\MonthlyWorkedHours;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;
use App\Models\leave;
use App\Models\LeaveType;
use Carbon\CarbonPeriod;


class AttendanceController extends Controller
{

	use MonthlyWorkedHours;

	public $date_attendance = [];
	public $date_attendance_ymd = [];
	public $date_range = [];
	public $work_days = 0;
	public $approvedLeaves = null;
	public $holidays = null;
	public $monthlyPaidLeaveMinutes = [];

	public function index(Request $request)
	{
		$logged_user = auth()->user();

		// $selected_date = Carbon::parse($request->filter_month_year)->format('Y-m-d') ?? now()->format('Y-m-d');
		if (!empty($request->filter_month_year)) {
            try {
                $rawDate = str_replace(['/', '.'], '-', trim($request->filter_month_year));
                $selected_date = Carbon::parse($rawDate)->format('Y-m-d');
            } catch (\Exception $e) {
                $selected_date = now()->format('Y-m-d');
            }
        } else {
            $selected_date = now()->format('Y-m-d');
        }

        // dd($selected_date);


		if (request()->ajax()) {
			//employee attendance of selected date

			if (!empty($selected_date)) {
                // ✅ Filter date selected — fetch data normally
                if ($logged_user->role_users_id != 1 && $logged_user->role_users_id != 3) {
                    // Regular employee
                    $employee = Employee::with([
                        'employeeAttendance' => function ($query) use ($selected_date) {
                            $query->where('attendance_date', $selected_date);
                        },
                        'college:id,name',
                    ])
                        ->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
                        ->where('id', '=', $logged_user->id)
                        ->where('is_active', 1)
                        ->get();
                } elseif ($logged_user->role_users_id == 3) {
                    // HR
                    $employee = Employee::with([
                        'employeeAttendance' => function ($query) use ($selected_date) {
                            $query->where('attendance_date', $selected_date);
                        },
                        'college:id,name',
                    ])
                        ->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
                        ->whereIn('college_id', explode(',', $logged_user->college_id))
                        ->where('is_active', 1)
                        ->get();
                } elseif ($logged_user->role_users_id == 1) {
                    // Admin
                    $employee = Employee::with([
                        'employeeAttendance' => function ($query) use ($selected_date) {
                            $query->where('attendance_date', $selected_date);
                        },
                        'college:id,name',
                    ])
                        ->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
                        ->where('is_active', 1)
                        ->get();
                } else {
                    $employee = collect();
                }

            } else {
                // 🚫 No filter — return valid empty DataTable response
                return datatables()->of(collect([]))->make(true);
            }



			$holidays = Holiday::select('id', 'college_id', 'start_date', 'end_date', 'status')
				->where('start_date', '<=', $selected_date)
				->where('end_date', '>=', $selected_date)
				->where('status', '=', 1)
				->first();


			return datatables()->of($employee)
				->setRowId(function ($employee) {
					return $employee->id;
				})
				->addColumn('employee_name', function ($employee) {
					return $employee->full_name;
				})
				->addColumn('college', function ($employee) {
					return $employee->college->name;
				})
				->addColumn('attendance_date', function ($employee) use ($selected_date) {
					//if there is no employee attendance
					if ($employee->employeeAttendance->isEmpty()) {
						return Carbon::parse($selected_date)->format(env('Date_Format'));
					} else {
						//if there are employee attendance,get the first record
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->attendance_date;
					}
				})
				->addColumn('attendance_status', function ($employee) use ($holidays) {
					//if there are employee attendance,get the first record
					if ($employee->employeeAttendance->isEmpty()) {

						if ($holidays) {
							if ($employee->college_id == $holidays->college_id) {
								return trans('file.Holiday');
							}
						}


						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->attendance_status;
					}
				})
				->addColumn('clock_in', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->clock_in;
					}
				})
				->addColumn('clock_out', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->last();

						return $attendance_row->clock_out;
					}
				})
				->addColumn('late_in', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->time_late;
					}
				})
				->addColumn('late_leaving', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->late_leaving;
					}
				})

				->addColumn('early_in', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->early_leaving;
					}
				})
				->addColumn('early_leaving', function ($employee) {
					if ($employee->employeeAttendance->isEmpty()) {
						return '---';
					} else {
						$attendance_row = $employee->employeeAttendance->first();

						return $attendance_row->early_leaving;
					}
				})
				// ->addColumn('total_work', function ($employee) {
				// 	if ($employee->employeeAttendance->isEmpty()) {
				// 		return '---';
				// 	} else {
				// 		$attendance_row = $employee->employeeAttendance->first();

				// 		return $attendance_row->total_work;
				// 	}
				// })
				// ->addColumn('overtime', function ($employee) {
				// 	if ($employee->employeeAttendance->isEmpty()) {
				// 		return '---';
				// 	} else {
				// 		$attendance_row = $employee->employeeAttendance->first();

				// 		return $attendance_row->overtime;
				// 	}
				// })

				// ->addColumn('total_rest', function ($employee) {
				// 	if ($employee->employeeAttendance->isEmpty()) {
				// 		return '---';
				// 	} else {
				// 		$attendance_row = $employee->employeeAttendance->first();

				// 		return $attendance_row->total_rest;
				// 	}
				// })
				->rawColumns(['action'])
				->make(true);
		}

		return view('timesheet.attendance.attendance');
	}


	public function employeeAttendance(Request $request, $id)
	{

		$data = [];

		//current day
		$current_day = now()->format(env('Date_Format'));

		//getting the latest instance of employee_attendance
		$employee_attendance_last = Attendance::where('attendance_date', now()->format('Y-m-d'))
			->where('employee_id', $id)->orderBy('id', 'desc')->first() ?? null;

		//shift in-shift out timing
		try {
			$shift_in = new DateTime($request->office_shift_in);
			$shift_out = new DateTime($request->office_shift_out);
			$current_time = new DateTime(now());
		} catch (Exception $e) {
			return $e;
		}


		$data['employee_id'] = $id;
		$data['attendance_date'] = $current_day;


		//if employee attendance record was not found
		// FOR CLOCK IN
		if (!$employee_attendance_last) {
			// if employee is late
			if ($current_time > $shift_in) {
				$data['clock_in'] = $current_time->format('H:i');
				$timeDifference = $shift_in->diff(new DateTime($data['clock_in']))->format('%H:%I');
				$data['time_late'] = $timeDifference;
			} // if employee is early or on time
			else {
				if (env('ENABLE_EARLY_CLOCKIN') != NULL) {
					$data['clock_in'] = $current_time->format('H:i');
				} else {
					$data['clock_in'] = $shift_in->format('H:i');
				}
			}

			$data['attendance_status'] = 'present';
			$data['clock_in_out'] = 1;
			$data['clock_in_ip'] = $request->ip();

			//creating new attendance record
			Attendance::create($data);
			$this->setSuccessMessage(__('Clocked In Successfully'));
			return redirect()->back();
		}
		// if there is a record of employee attendance
		//FOR CLOCK OUT
		//if ($employee_attendance_last)
		else {
			//checking if the employee is not both clocked in + out (1)
			if ($employee_attendance_last->clock_in_out == 1) {
				if ($current_time > $shift_in || env('ENABLE_EARLY_CLOCKIN') != NULL) {
					$employee_last_clock_in = new DateTime($employee_attendance_last->clock_in);
					$data['clock_out'] = $current_time->format('H:i');
					// if employee is early leaving
					if ($current_time < $shift_out) {
						$timeDifference = $shift_out->diff(new DateTime($data['clock_out']))->format('%H:%I');
						$data['early_leaving'] = $timeDifference;
					}
					// calculating total work
					$prev_work = new DateTime($employee_attendance_last->total_work);
					$total_work = $prev_work->add($employee_last_clock_in->diff(new DateTime($data['clock_out'])));
					$data['total_work'] = $total_work->format('H:i');

					// Overtime calculation
					$duty_time = new DateTime($shift_in->diff($shift_out)->format('%H:%I'));
					if ($total_work > $duty_time) {
						$data['overtime'] = $total_work->diff($duty_time)->format('%H:%I');
					}
					$data['clock_out_ip'] = $request->ip();
					$data['clock_in_out'] = 0;
					//updating record
					$attendance = Attendance::findOrFail($employee_attendance_last->id);
					$attendance->update($data);
				} else {
					Attendance::whereId($employee_attendance_last->id)->delete();
				}

				$this->setSuccessMessage(__('Clocked Out Successfully'));
				return redirect()->back();
			}
			// if employee is both clocked in + out
			// if ($employee_attendance_last->clock_in_out == 0)
			else {
				$data['clock_in'] = $current_time->format('H:i');
				// last clock out (needed for calculation rest time)
				$employee_last_clock_out = new DateTime($employee_attendance_last->clock_out);
				$data['total_rest'] = $employee_last_clock_out->diff(new DateTime($data['clock_in']))->format('%H:%I');
				$data['total_work'] = $employee_attendance_last->total_work;
				$data['overtime'] = $employee_attendance_last->overtime;
				$data['clock_in_out'] = 1;
				$data['clock_in_ip'] = $request->ip();

				Attendance::whereId($employee_attendance_last->id)->update(['total_work' => '00:00', 'overtime' => '00:00']);
				// creating new attendance
				Attendance::create($data);
				$this->setSuccessMessage(__('Clocked In Successfully'));
				return redirect()->back();
			}
		}

		return response()->json(trans('file.Success'));
	}


	public function test($request, $companies, $start_date, $end_date)
	{
		$request->employee_id   = 9;
		$request->company_id    = 1;
		$request->department_id = 1;


		$employee = Employee::with([
			'officeShift',
			'employeeAttendance' => function ($query) use ($start_date, $end_date) {
				$query->whereBetween('attendance_date', [$start_date, $end_date]);
			},
			'employeeLeave',
			'company:id,company_name',
			'company.companyHolidays'
		])
			->select('id', 'company_id', 'first_name', 'last_name', 'office_shift_id', 'joining_date')
			->where('is_active', '=', 1);

		if ($request->employee_id) {
			$employee = $employee->where('id', '=', $request->employee_id)->get();
		} elseif ($request->department_id) {
			$employee = $employee->where('department_id', '=', $request->department_id)->get();
		} elseif ($request->company_id) {
			$employee = $employee->where('company_id', '=', $request->company_id)->get();
		}

		$begin = new DateTime($start_date);
		$end = new DateTime($end_date);
		$end->modify('+1 day');
		$interval = DateInterval::createFromDateString('1 day');
		$period   = new DatePeriod($begin, $interval, $end);
		$date_range = [];
		foreach ($period as $dt) {
			$date_range[] = $dt->format(env('Date_Format'));
		}
		$emp_attendance_date_range = [];


		foreach ($employee as $key1 => $emp) {
			$all_attendances_array = $emp->employeeAttendance->groupBy('attendance_date')->toArray();
			$leaves = $emp->employeeLeave;
			$shift = $emp->officeShift->toArray();
			$holidays = $emp->company->companyHolidays;
			$joining_date = Carbon::parse($emp->joining_date)->format(env('Date_Format'));
			foreach ($date_range as $key2 => $dt_r) {
				$emp_attendance_date_range[$key1 * count($date_range) + $key2]['id'] = $emp->id;
				$emp_attendance_date_range[$key1 * count($date_range) + $key2]['employee_name'] = ($key2 == 0) ? '<strong>' . $emp->full_name . '</strong>' : $emp->full_name;
				$emp_attendance_date_range[$key1 * count($date_range) + $key2]['company'] = $emp->company->company_name;
				$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_date'] = Carbon::parse($dt_r)->format(env('Date_Format'));

				//attendance status
				$day = strtolower(Carbon::parse($dt_r)->format('l')) . '_in';
				if (strtotime($dt_r) < strtotime($joining_date)) {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = __('Not Join');
				} elseif (empty($shift[$day])) {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = __('Off Day');
				} elseif (array_key_exists($dt_r, $all_attendances_array)) {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = trans('file.present');
				} else {
					foreach ($leaves as $leave) {
						// Test Start
						// $start_date = Carbon::parse($leave->start_date);
						// $end_date   = Carbon::parse($leave->end_date);
						// $dateRange  = Carbon::parse($dt_r);

						$leaveDateTimesStart = strtotime($leave->start_date);
						$leaveDateTimesEnd   = strtotime($leave->end_date);
						$dateRange           = strtotime($dt_r);

						return $leaveDateTimesStart;

						if ($leaveDateTimesStart <= $dateRange) {
							return $dt_r;
						}
						// return gettype($start_date);

						// if ($start_date->lte($dateRange) && $end_date->gte($dateRange)) {
						//     // $date1 is less than or equal to $date2 || // $date1 is greater than or equal to $date2
						//     return $dateRange;
						// }

						return $dt_r;

						// Test End

						if ($leave->start_date <= $dt_r && $leave->end_date >= $dt_r) {
							$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = __('On Leave');
						}
					}
					foreach ($holidays as $holiday) {
						if ($holiday->start_date <= $dt_r && $holiday->end_date >= $dt_r) {
							$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = __('On Holiday');
						}
					}
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['attendance_status'] = trans('Absent');
				}

				//attendance status

				//clock in
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$first = current($all_attendances_array[$dt_r])['clock_in'];
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['clock_in'] = $first;
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['clock_in'] = '---';
				}
				//clock in

				//clock out
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$last = end($all_attendances_array[$dt_r])['clock_out'];
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['clock_out'] = $last;
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['clock_out'] = '---';
				}
				//clock out

				//time late
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$first = current($all_attendances_array[$dt_r])['time_late'];
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['time_late'] = $first;
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['time_late'] = '---';
				}
				//time late

				//early_leaving
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$last = end($all_attendances_array[$dt_r])['early_leaving'];
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['early_leaving'] = $last;
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['early_leaving'] = '---';
				}
				//early_leaving

				//overtime
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$total = 0;
					foreach ($all_attendances_array[$dt_r] as $all_attendance_item) {
						sscanf($all_attendance_item['overtime'], '%d:%d', $hour, $min);
						$total += $hour * 60 + $min;
					}
					if ($h = floor($total / 60)) {
						$total %= 60;
					}
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['overtime'] = sprintf('%02d:%02d', $h, $total);
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['overtime'] = '---';
				}
				//overtime

				//total_work
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$total = 0;
					foreach ($all_attendances_array[$dt_r] as $all_attendance_item) {
						sscanf($all_attendance_item['total_work'], '%d:%d', $hour, $min);
						$total += $hour * 60 + $min;
					}
					if ($h = floor($total / 60)) {
						$total %= 60;
					}
					$sum_total = 0 + $total;
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['total_work'] = sprintf('%02d:%02d', $h, $total);
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['total_work'] = '---';
				}
				//total_work

				//total_rest
				if (array_key_exists($dt_r, $all_attendances_array)) {
					$total = 0;
					foreach ($all_attendances_array[$dt_r] as $all_attendance_item) {
						//formatting in hour:min and separating them
						sscanf($all_attendance_item['total_rest'], '%d:%d', $hour, $min);
						//converting in minute
						$total += $hour * 60 + $min;
					}
					// if minute is greater than hour then $h= hour
					if ($h = floor($total / 60)) {
						//$total = minute (after excluding hour)
						$total %= 60;
					}
					//returning back to hour:minute format
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['total_rest'] = sprintf('%02d:%02d', $h, $total);
				} else {
					$emp_attendance_date_range[$key1 * count($date_range) + $key2]['total_rest'] = '---';
				}
				//total_rest
			}
		}
		return 'END';
	}



	public function dateWiseAttendance(Request $request)
	{
		$logged_user = auth()->user();


		if(auth()->user()->role_users_id == 3){
			$colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->select('id', 'name')->get();
		}else{
			$colleges = College::select('id', 'name')->get();
		}


		$start_date = $request->filled('filter_start_date') ? Carbon::parse(str_replace(['/', '.'], '-', trim($request->filter_start_date)))->format('Y-m-d') : null;
		$end_date = $request->filled('filter_end_date') ? Carbon::parse(str_replace(['/', '.'], '-', trim($request->filter_end_date)))->format('Y-m-d') : null;

		if ($request->ajax()) {
			$emp_attendance_date_range = [];

			if ($start_date && $end_date && ($request->college_id || $request->department_id || $request->employee_id)) {

				// Employee query with attendance in date range
				$employeeQuery = Employee::with([
					'employeeAttendance' => function ($query) use ($start_date, $end_date) {
						$query->whereBetween('attendance_date', [$start_date, $end_date]);
					},
					'college:id,name',
				])->select('id', 'college_id', 'first_name', 'last_name', 'department_id', 'prefix_id');

				if ($request->employee_id) {
					$employeeQuery->where('id', $request->employee_id);
				} elseif ($request->department_id) {
					$employeeQuery->where('department_id', $request->department_id);
				} elseif ($request->college_id) {
					$employeeQuery->where('college_id', $request->college_id);
				}

				$employees = $employeeQuery->get();

				// Build date range
				$begin = new DateTime($start_date);
				$end = new DateTime($end_date);
				$end->modify('+1 day');
				$interval = DateInterval::createFromDateString('1 day');
				$period = new DatePeriod($begin, $interval, $end);

				$date_range = [];
				foreach ($period as $dt) {
					$date_range[] = $dt->format('Y-m-d');
				}

				// Loop through employees and dates
				foreach ($employees as $key1 => $emp) {
					// Attendance grouped by formatted date (Y-m-d)
					$attendances = $emp->employeeAttendance->keyBy(function ($item) {
						return Carbon::parse($item->attendance_date)->format('Y-m-d');
					});

					foreach ($date_range as $key2 => $dt_r) {
						$index = $key1 * count($date_range) + $key2;

						$row = [];
						$row['id'] = $emp->id;
						$row['employee_name'] = $key2 === 0
							? '<strong>' . $emp->full_name . '</strong>'
							: $emp->full_name;
						$row['college'] = $emp->college->name ?? '---';
						$row['attendance_date'] = Carbon::parse($dt_r)->format(env('Date_Format', 'd-m-Y'));

						// Initialize all keys, including early_in and late_leaving
						$row['clock_in'] = $row['clock_out'] = $row['early_in'] = $row['time_late'] =
							$row['early_leaving'] = $row['late_leaving'] = $row['overtime'] =
							$row['total_work'] = $row['total_rest'] = '---';

						$row['attendance_status'] = '---';

						$att = $attendances[$dt_r] ?? null;

						if ($att) {
							$row['clock_in'] = $att->clock_in ?? '---';
							$row['clock_out'] = $att->clock_out ?? '---';
							$row['early_in'] = $att->early_in ?? '---';
							$row['time_late'] = $att->time_late ?? '---';
							$row['early_leaving'] = $att->early_leaving ?? '---';
							$row['late_leaving'] = $att->late_leaving ?? '---';
							$row['total_work'] = $att->total_work ?? '---';
							$row['overtime'] = $att->overtime ?? '---';
							$row['total_rest'] = $att->total_rest ?? '---';
						}

						// Check holiday
						$holiday = Holiday::where('start_date', '<=', $dt_r)
							->where('end_date', '>=', $dt_r)
							->where('status', 1)
							->where(function ($q) use ($emp) {
								$q->whereNull('college_id')->orWhere('college_id', $emp->college_id);
							})->first();

						if ($holiday) {
							$row['attendance_status'] = __('Holiday');
						} elseif ($att) {
							$row['attendance_status'] = $att->attendance_status ?? __('---');
						} else {
							$row['attendance_status'] = __('---');
						}

						$emp_attendance_date_range[$index] = $row;
					}
				}
			}
            else{
                return datatables()->of(collect([]))->make(true);
            }

			return datatables()->of($emp_attendance_date_range)
				->setRowId(fn($row) => $row['id'])
				->addColumn('employee_name', fn($row) => $row['employee_name'])
				->addColumn('college', fn($row) => $row['college'])
				->addColumn('attendance_date', fn($row) => $row['attendance_date'])
				->addColumn('attendance_status', fn($row) => $row['attendance_status'])
				->addColumn('clock_in', fn($row) => $row['clock_in'])
				->addColumn('clock_out', fn($row) => $row['clock_out'])
				->addColumn('early_in', fn($row) => $row['early_in'])
				->addColumn('time_late', fn($row) => $row['time_late'])
				->addColumn('early_leaving', fn($row) => $row['early_leaving'])
				->addColumn('late_leaving', fn($row) => $row['late_leaving'])
				// ->addColumn('total_work', fn($row) => $row['total_work'])
				// ->addColumn('overtime', fn($row) => $row['overtime'])
				// ->addColumn('total_rest', fn($row) => $row['total_rest'])
				->rawColumns(['employee_name'])
				->make(true);
		}

		return view('timesheet.dateWiseAttendance.index', compact('colleges'));
	}







	public function monthlyAttendance(Request $request)
	{
		$logged_user = auth()->user();


		if(auth()->user()->role_users_id == 3){
			$colleges = College::whereIn('id',explode(',', auth()->user()->college_id))->select('id', 'name')->get();
		}else{
			$colleges = College::select('id', 'name')->get();
		}


		$month_year = $request->filter_month_year;
		// dd($month_year);



		$first_date = date('Y-m-d', strtotime('first day of ' . $month_year));
		$last_date = date('Y-m-d', strtotime('last day of ' . $month_year));

		$begin = new DateTime($first_date);
		$end = new DateTime($last_date);
		$end->modify('+1 day');

		$interval = DateInterval::createFromDateString('1 day');
		$period = new DatePeriod($begin, $interval, $end);

		$this->date_range = [];
		$this->date_attendance = [];
		$this->date_attendance_ymd = [];

		foreach ($period as $dt) {
			$this->date_range[] = $dt->format("d D");
			$this->date_attendance[] = $dt->format(env('Date_Format'));
			$this->date_attendance_ymd[] = $dt->format('Y-m-d');
		}



		// if ($logged_user->can('view-attendance'))
		// {
		if (request()->ajax()) {
			if (!($logged_user->can('monthly-attendances')) && auth()->user()->role_users_id != 3) //Correction
			{
				$employee = Employee::with([
					'employeeAttendance' => function ($query) use ($first_date, $last_date) {
						$query->whereBetween('attendance_date', [$first_date, $last_date]);
					},
					'college:id,name',
				])
					->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
					->where('is_active', 1)
					->whereId($logged_user->id)
					->get();
			} else {
				//Previous
				if (!empty($request->filter_college) && !empty($request->filter_employee)) {
					$employee = Employee::with([
						'employeeAttendance' => function ($query) use ($first_date, $last_date) {
							$query->whereBetween('attendance_date', [$first_date, $last_date]);
						},
						'college:id,name',
					])
						->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
						->whereId($request->filter_employee)->get();
				} elseif (!empty($request->filter_employee)) {
					$employee = Employee::with([
						'employeeAttendance' => function ($query) use ($first_date, $last_date) {
							$query->whereBetween('attendance_date', [$first_date, $last_date]);
						},
						'college:id,name',
					])
						->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
						->whereId($request->filter_employee)->get();
				} elseif (!empty($request->filter_college)) {
					$employee = Employee::with([
						'employeeAttendance' => function ($query) use ($first_date, $last_date) {
							$query->whereBetween('attendance_date', [$first_date, $last_date]);
						},
						'college:id,name',
					])
						->select('id', 'college_id', 'first_name', 'last_name', 'prefix_id')
						->where('college_id', $request->filter_college)->where('is_active', 1)
						->get();
				} else {
					return datatables()->of(collect([]))
						->with([
							'date_range' => $this->date_range,
						])
						->make(true);
				}
			}

			// Pre-fetch approved leaves and holidays for all returned employees in the month (No N+1)
			$empIds = $employee->pluck('id')->toArray();
			$this->approvedLeaves = leave::with('LeaveType')
				->whereIn('employee_id', $empIds)
				->where(function ($q) {
					$q->where('status', 'approved')
					  ->orWhere('status', 1);
				})
				->get()
				->groupBy('employee_id');

			$this->holidays = Holiday::where('status', 1)
				->where(function ($q) use ($first_date, $last_date) {
					$q->whereBetween('start_date', [$first_date, $last_date])
					  ->orWhereBetween('end_date', [$first_date, $last_date]);
				})
				->get();

			$this->monthlyPaidLeaveMinutes = [];

			return datatables()->of($employee)
				->setRowId(function ($row) {
					$this->work_days = 0;
					$this->monthlyPaidLeaveMinutes[$row->id] = 0;

					return $row->id;
				})
				->addColumn('employee_name', function ($row) {
					$name = $row->full_name;
					$college_name = $row->college->name;

					return $name . '(' . $college_name . ')';
				})
				->addColumn('day1', function ($row) {
					return $this->checkAttendanceStatus($row, 0);
				})
				->addColumn('day2', function ($row) {
					return $this->checkAttendanceStatus($row, 1);
				})
				->addColumn('day3', function ($row) {
					return $this->checkAttendanceStatus($row, 2);
				})
				->addColumn('day4', function ($row) {
					return $this->checkAttendanceStatus($row, 3);
				})
				->addColumn('day5', function ($row) {
					return $this->checkAttendanceStatus($row, 4);
				})
				->addColumn('day6', function ($row) {
					return $this->checkAttendanceStatus($row, 5);
				})
				->addColumn('day7', function ($row) {
					return $this->checkAttendanceStatus($row, 6);
				})
				->addColumn('day8', function ($row) {
					return $this->checkAttendanceStatus($row, 7);
				})
				->addColumn('day9', function ($row) {
					return $this->checkAttendanceStatus($row, 8);
				})
				->addColumn('day10', function ($row) {
					return $this->checkAttendanceStatus($row, 9);
				})
				->addColumn('day11', function ($row) {
					return $this->checkAttendanceStatus($row, 10);
				})
				->addColumn('day12', function ($row) {
					return $this->checkAttendanceStatus($row, 11);
				})
				->addColumn('day13', function ($row) {
					return $this->checkAttendanceStatus($row, 12);
				})
				->addColumn('day14', function ($row) {
					return $this->checkAttendanceStatus($row, 13);
				})
				->addColumn('day15', function ($row) {
					return $this->checkAttendanceStatus($row, 14);
				})
				->addColumn('day16', function ($row) {
					return $this->checkAttendanceStatus($row, 15);
				})
				->addColumn('day17', function ($row) {
					return $this->checkAttendanceStatus($row, 16);
				})
				->addColumn('day18', function ($row) {
					return $this->checkAttendanceStatus($row, 17);
				})
				->addColumn('day19', function ($row) {
					return $this->checkAttendanceStatus($row, 18);
				})
				->addColumn('day20', function ($row) {
					return $this->checkAttendanceStatus($row, 19);
				})
				->addColumn('day21', function ($row) {
					return $this->checkAttendanceStatus($row, 20);
				})
				->addColumn('day22', function ($row) {
					return $this->checkAttendanceStatus($row, 21);
				})
				->addColumn('day23', function ($row) {
					return $this->checkAttendanceStatus($row, 22);
				})
				->addColumn('day24', function ($row) {
					return $this->checkAttendanceStatus($row, 23);
				})
				->addColumn('day25', function ($row) {
					return $this->checkAttendanceStatus($row, 24);
				})
				->addColumn('day26', function ($row) {
					return $this->checkAttendanceStatus($row, 25);
				})
				->addColumn('day27', function ($row) {
					return $this->checkAttendanceStatus($row, 26);
				})
				->addColumn('day28', function ($row) {
					return $this->checkAttendanceStatus($row, 27);
				})
				->addColumn('day29', function ($row) {
					return $this->checkAttendanceStatus($row, 28);
				})
				->addColumn('day30', function ($row) {
					return $this->checkAttendanceStatus($row, 29);
				})
				->addColumn('day31', function ($row) {
					return $this->checkAttendanceStatus($row, 30);
				})
				->addColumn('worked_days', function ($row) {
					return $this->work_days;
				})
				->addColumn('total_worked_hours', function ($row) {
					$worked = $this->totalWorkedHours($row);
					$paidLeaveMins = $this->monthlyPaidLeaveMinutes[$row->id] ?? 0;
					if ($paidLeaveMins > 0) {
						$hrs = 0;
						$mins = 0;
						if ($worked && $worked !== 0 && $worked !== '0' && is_string($worked)) {
							sscanf($worked, '%d:%d', $hrs, $mins);
						}
						$totalMins = ($hrs * 60) + $mins + $paidLeaveMins;
						return sprintf('%02d:%02d', floor($totalMins / 60), $totalMins % 60);
					}
					return $worked;
				})

				->with([
					'date_range' => $this->date_range,
				])
				->make(true);
		}

		return view('timesheet.monthlyAttendance.index', compact('colleges'));
		// }
		// return response()->json(['success' => __('You are not authorized')]);
	}



	public function checkAttendanceStatus($emp, $index)
	{
		if (!isset($this->date_attendance[$index])) {
			return '';
		}

		$dt_r = $this->date_attendance[$index]; // current date
		$dt_ymd = $this->date_attendance_ymd[$index] ?? (function () use ($dt_r) {
			try {
				return Carbon::parse(str_replace('/', '-', $dt_r))->format('Y-m-d');
			} catch (\Exception $e) {
				return $dt_r;
			}
		})();

		// ── PRIORITY 1: Holiday Check ────────────────────────────────
		$holiday = null;
		if ($this->holidays) {
			$holiday = $this->holidays->first(function ($h) use ($dt_ymd, $emp) {
				$hStart = Carbon::parse(str_replace('/', '-', $h->start_date))->format('Y-m-d');
				$hEnd = Carbon::parse(str_replace('/', '-', $h->end_date ?? $h->start_date))->format('Y-m-d');
				$inCollege = empty($h->college_id) || $h->college_id == $emp->college_id;
				return ($dt_ymd >= $hStart && $dt_ymd <= $hEnd && $inCollege);
			});
		} else {
			$holiday = Holiday::where('start_date', '<=', $dt_ymd)
				->where('end_date', '>=', $dt_ymd)
				->where('status', 1)
				->where(function ($q) use ($emp) {
					$q->whereNull('college_id')->orWhere('college_id', $emp->college_id);
				})->first();
		}

		if ($holiday) {
			return __('H');
		}

		// ── PRIORITY 2: Approved Leave (Live Check - Precedence over DB) ──
		$empLeaves = $this->approvedLeaves ? $this->approvedLeaves->get($emp->id, collect()) : collect();
		if ($empLeaves->isEmpty() && !$this->approvedLeaves) {
			$empLeaves = leave::with('LeaveType')
				->where('employee_id', $emp->id)
				->where(function ($q) {
					$q->where('status', 'approved')->orWhere('status', 1);
				})->get();
		}

		$matchedLeave = $this->isDateInLeave($dt_ymd, $empLeaves);
		if ($matchedLeave) {
			$leaveType = $matchedLeave->LeaveType;
			$code = trim($leaveType->short_name ?? $leaveType->leave_type ?? 'L');
			$isPaid = (bool)($leaveType->paid ?? 1);

			if ($isPaid) {
				$this->work_days++;
				$this->monthlyPaidLeaveMinutes[$emp->id] = ($this->monthlyPaidLeaveMinutes[$emp->id] ?? 0) + 480;
			}
			return $code;
		}

		// ── PRIORITY 3: Database Attendance Record ───────────────────
		$attendance = $emp->employeeAttendance ? $emp->employeeAttendance->first(function ($att) use ($dt_r, $dt_ymd) {
			return $att->attendance_date == $dt_r || $att->getRawOriginal('attendance_date') == $dt_ymd;
		}) : null;

		if ($attendance) {
			$status = $attendance->attendance_status ?? '---';
			$cleanStatus = strtoupper(trim($status));
			if (
				in_array($cleanStatus, ['P', 'PRESENT', 'WO', 'WEEK OFF', 'WO-I', 'WO-II', 'WO-III', 'WO-IV', 'WO-V', 'CL', 'ML', 'EL', 'OD', 'DL', 'SV', 'WV', 'HL', 'SL', 'RL', 'CCL', 'PL']) ||
				str_starts_with($cleanStatus, 'LP')
			) {
				$this->work_days++;
			}
			return $status;
		}

		return '---';
	}


	public function updateAttendance(Request $request)
	{
		$logged_user = auth()->user();

		if(auth()->user()->role_users_id == 3){
			$colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->select('id', 'name')->get();
		}else{
			$colleges = College::select('id', 'name')->get();
		}

		if ($logged_user->can('edit-attendance') || auth()->user()->role_users_id == 3) {
			if (request()->ajax()) {

				$employee_attendance = Attendance::where('employee_id', $request->employee_id)
					->whereDate('attendance_date', '>=', Carbon::parse($request->attendance_date1)->format('Y-m-d'))
					->whereDate('attendance_date', '<=', Carbon::parse($request->attendance_date2)->format('Y-m-d'))
					->get();


				return datatables()->of($employee_attendance)
					->setRowId(function ($row) {
						return $row->id;
					})
					->addColumn('date', function ($row) {
						return $row->attendance_date ?? '---';
					})
					->addColumn('clock_in', function ($row) {
						return $row->clock_in ?? '---';
					})
					->addColumn('clock_out', function ($row) {
						return $row->clock_out ?? '---';
					})
					->addColumn('action', function ($row) {
						if (auth()->user()->can('user-edit') || auth()->user()->role_users_id == 3) {
							$button = '<button type="button" name="edit" id="' . $row->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
							$button .= '&nbsp;&nbsp;&nbsp;';
							$button .= '<button type="button" name="delete" id="' . $row->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

							return $button;
						} else {
							return '';
						}
					})
					->rawColumns(['action'])
					->make(true);
			}

			return view('timesheet.updateAttendance.index', compact('colleges'));
		}
		return response()->json(['success' => __('You are not authorized')]);
	}

	public function updateAttendanceGet($id)
	{
		$attendance = Attendance::select('id', 'clock_in', 'clock_out', 'attendance_date')->findOrFail($id);
		$attendance->clock_in = (new DateTime($attendance->clock_in))->format('h:iA');
		$attendance->clock_out = (new DateTime($attendance->clock_out))->format('h:iA');
		return response()->json(['data' => $attendance]);
	}

	public function updateAttendanceStore(Request $request)
	{
		if ($request->employee_id && $request->attendance_date) {
			try {
				$attDate = Carbon::parse($request->attendance_date);
				$isClosed = Attendance::where('employee_id', $request->employee_id)
					->whereYear('attendance_date', $attDate->year)
					->whereMonth('attendance_date', $attDate->month)
					->where('Is_checked', 1)
					->exists() || \App\Services\SalaryLockService::isSalaryLocked($request->employee_id, $attDate->format('F Y'));

				if ($isClosed) {
					return response()->json([
						'errors' => ['Attendance cannot be added. Attendance for this month is already closed for this employee.']
					]);
				}
			} catch (\Exception $e) {
				// Let validator in attendanceHandler handle invalid date format
			}
		}

		$data = $this->attendanceHandler($request);
		if ($data instanceof \Illuminate\Http\JsonResponse) {
			return $data;
		}
		Attendance::insert($data);
		return response()->json(['success' => __('Data is successfully updated')]);
	}

	public function attendanceHandler($request)
	{
		$validator = Validator::make(
			$request->only('attendance_date', 'clock_in', 'clock_out'),
			[
				'attendance_date' => 'required|date',
				'clock_in' => 'required',
				'clock_out' => 'required'
			]
		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}


		$employee_id = $request->employee_id;
		$attendance_date = $request->attendance_date;

		$attDate = Carbon::parse($attendance_date);
		$isClosed = Attendance::where('employee_id', $employee_id)
			->whereYear('attendance_date', $attDate->year)
			->whereMonth('attendance_date', $attDate->month)
			->where('Is_checked', 1)
			->exists() || \App\Services\SalaryLockService::isSalaryLocked($employee_id, $attDate->format('F Y'));

		if ($isClosed) {
			return response()->json([
				'errors' => ['Attendance cannot be modified. Attendance or salary for this month is already closed/finalized for this employee.']
			]);
		}
		$clockIn = $request->clock_in;
		$clockOut = $request->clock_out;



		$employee = Employee::findOrFail($employee_id);

		$attendance_date_day = Carbon::parse($attendance_date);

		$office_shift = office_shift::where('id', $employee->office_shift_id)->first();

		$shift_in_time = Carbon::createFromFormat('h:iA', $office_shift->shift_in)->format('H:i');
		$shift_out_time = Carbon::createFromFormat('h:iA', $office_shift->shift_out)->format('H:i');

		$shiftInTime = Carbon::parse($shift_in_time);
		$shiftOutTime = Carbon::parse($shift_out_time);
		// dd($employee, $office_shift,$shift_in_time,$shift_out_time,$shiftInTime,$shiftOutTime);


		// Default values
		$total_work = $early_in = $time_late = $early_leaving = $late_leaving = $overtime = '00:00';
		$clockInAmPm = $clockOutAmPm = '';

		// Only calculate if status is 'P'

		// If clockIn exists
		if (!empty($clockIn)) {
			$clockInTime = Carbon::parse($clockIn);
			$clockInAmPm = $clockInTime->format('h:i A');

			$time_late = $clockInTime > $shiftInTime ? $clockInTime->diff($shiftInTime)->format('%H:%I') : '00:00';
			$early_in = $clockInTime < $shiftInTime ? $shiftInTime->diff($clockInTime)->format('%H:%I') : '00:00';
		}

		// If clockOut exists
		if (!empty($clockOut)) {
			$clockOutTime = Carbon::parse($clockOut);
			$clockOutAmPm = $clockOutTime->format('h:i A');

			// Total Work = ClockOut - ClockIn only if both exist
			if (!empty($clockIn)) {
				$total_work_duration = $clockOutTime->diff($clockInTime);
				$total_work = $total_work_duration->format('%H:%I');

				// Total work minutes
				$workMinutes = ($total_work_duration->h * 60) + $total_work_duration->i;

				// Overtime if > 8 hours (480 mins)
				if ($workMinutes > 480) {
					$overtimeMinutes = $workMinutes - 480;
					$overtimeHours = floor($overtimeMinutes / 60);
					$overtimeMins = $overtimeMinutes % 60;
					$overtime = sprintf('%02d:%02d', $overtimeHours, $overtimeMins);
				} else {
					$overtime = '00:00';
				}
			}

			// Early Leaving / Late Leaving based on shift out time
			$early_leaving = $clockOutTime < $shiftOutTime ? $shiftOutTime->diff($clockOutTime)->format('%H:%I') : '00:00';
			$late_leaving  = $clockOutTime > $shiftOutTime ? $clockOutTime->diff($shiftOutTime)->format('%H:%I') : '00:00';
		}



		$data[] = [
			'employee_id' => $employee->id,
			'staff_id' => $employee->staff_id,
			'attendance_date' => $attendance_date_day,
			'clock_in' => $clockInAmPm,
			'clock_out' => $clockOutAmPm,
			'attendance_status' => 'P',
			'Is_checked' => 0,
			'early_in' => $early_in,
			'time_late' => $time_late,
			'early_leaving' => $early_leaving,
			'late_leaving' => $late_leaving,
			'overtime' => $overtime,
			'total_work' => $total_work,
		];
		// dd($data);

		return $data;
	}



	public function updateAttendanceUpdate(Request $request)
	{
		$validator = Validator::make(
			$request->only('attendance_date', 'clock_in', 'clock_out'),
			[
				'attendance_date' => 'required|date',
				'clock_in' => 'required',
				'clock_out' => 'required'
			]
		);

		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}

		$attendance_id = $request->hidden_id;
		$employee_id = $request->employee_id;
		$attendance_date = $request->attendance_date;

		$attDate = Carbon::parse($attendance_date);
		$isClosed = Attendance::where('employee_id', $employee_id)
			->whereYear('attendance_date', $attDate->year)
			->whereMonth('attendance_date', $attDate->month)
			->where('Is_checked', 1)
			->exists() || \App\Services\SalaryLockService::isSalaryLocked($employee_id, $attDate->format('F Y'));

		if ($isClosed) {
			return response()->json([
				'errors' => ['Attendance cannot be modified. Attendance or salary for this month is already closed/finalized for this employee.']
			]);
		}
		$clockIn = $request->clock_in;
		$clockOut = $request->clock_out;

		$employee = Employee::findOrFail($employee_id);
		$attendance_date_day = Carbon::parse($attendance_date)->format('Y-m-d');
		$office_shift = office_shift::where('id', $employee->office_shift_id)->first();

		$shift_in_time = Carbon::createFromFormat('h:iA', $office_shift->shift_in)->format('H:i');
		$shift_out_time = Carbon::createFromFormat('h:iA', $office_shift->shift_out)->format('H:i');

		$shiftInTime = Carbon::parse($shift_in_time);
		$shiftOutTime = Carbon::parse($shift_out_time);
		// dd($employee, $office_shift,$shift_in_time,$shift_out_time,$shiftInTime,$shiftOutTime);


		// Default values
		$total_work = $early_in = $time_late = $early_leaving = $late_leaving = $overtime = '00:00';
		$clockInAmPm = $clockOutAmPm = '';

		// Only calculate if status is 'P'

		// If clockIn exists
		if (!empty($clockIn)) {
			$clockInTime = Carbon::parse($clockIn);
			$clockInAmPm = $clockInTime->format('h:i A');

			$time_late = $clockInTime > $shiftInTime ? $clockInTime->diff($shiftInTime)->format('%H:%I') : '00:00';
			$early_in = $clockInTime < $shiftInTime ? $shiftInTime->diff($clockInTime)->format('%H:%I') : '00:00';
		}

		// If clockOut exists
		if (!empty($clockOut)) {
			$clockOutTime = Carbon::parse($clockOut);
			$clockOutAmPm = $clockOutTime->format('h:i A');

			// Total Work = ClockOut - ClockIn only if both exist
			if (!empty($clockIn)) {
				$total_work_duration = $clockOutTime->diff($clockInTime);
				$total_work = $total_work_duration->format('%H:%I');

				// Total work minutes
				$workMinutes = ($total_work_duration->h * 60) + $total_work_duration->i;

				// Overtime if > 8 hours (480 mins)
				if ($workMinutes > 480) {
					$overtimeMinutes = $workMinutes - 480;
					$overtimeHours = floor($overtimeMinutes / 60);
					$overtimeMins = $overtimeMinutes % 60;
					$overtime = sprintf('%02d:%02d', $overtimeHours, $overtimeMins);
				} else {
					$overtime = '00:00';
				}
			}

			// Early Leaving / Late Leaving based on shift out time
			$early_leaving = $clockOutTime < $shiftOutTime ? $shiftOutTime->diff($clockOutTime)->format('%H:%I') : '00:00';
			$late_leaving  = $clockOutTime > $shiftOutTime ? $clockOutTime->diff($shiftOutTime)->format('%H:%I') : '00:00';
		}

		// Update attendance
		$attendance = Attendance::where('Is_checked', 0)->find($attendance_id);
		if (!$attendance) {
			return response()->json(['errors' => ['Attendance cannot be updated. Payroll has already been generated.']]);

		}

		$updateData = [
			'employee_id'     => $employee->id,
			'staff_id'        => $employee->staff_id,
			'attendance_date' => $attendance_date_day,
			'clock_in'        => $clockInAmPm,
			'clock_out'       => $clockOutAmPm,
			'attendance_status' => 'P',
			'Is_checked'      => 0,
			'early_in'        => $early_in,
			'time_late'       => $time_late,
			'early_leaving'   => $early_leaving,
			'late_leaving'    => $late_leaving,
			'overtime'        => $overtime,
			'total_work'      => $total_work,
		];

		$attendance->update($updateData);

		return response()->json(['success' => 'Attendance successfully updated.']);
	}




	public function updateAttendanceDelete($id)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('delete-attendance') || auth()->user()->role_users_id == 3) {
			$deleted_att_info = Attendance::find($id);

			if ($deleted_att_info) {
				$attDate = Carbon::parse($deleted_att_info->getRawOriginal('attendance_date') ?: $deleted_att_info->attendance_date);
				$isClosed = $deleted_att_info->Is_checked == 1 || Attendance::where('employee_id', $deleted_att_info->employee_id)
					->whereYear('attendance_date', $attDate->year)
					->whereMonth('attendance_date', $attDate->month)
					->where('Is_checked', 1)
					->exists() || \App\Services\SalaryLockService::isSalaryLocked($deleted_att_info->employee_id, $attDate->format('F Y'));

				if ($isClosed) {
					return response()->json(['error' => __('Attendance cannot be deleted because attendance for this month is already closed.')]);
				}
			}

			Attendance::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);

		}
		return response()->json(['error' => __('You are not authorized')]);
	}


	public function import()
	{
		$logged_user = auth()->user();
		if ($logged_user->can('delete-attendance') || auth()->user()->role_users_id == 3) {
			return view('timesheet.attendance.import');
		}
		return abort(404, __('You are not authorized'));
	}

	public function importDeviceCsv()
	{
		if (!env('USER_VERIFIED')) {
			$this->setErrorMessage('This feature is disabled for demo!');
			return redirect()->back();
		}
		try {
			Excel::queueImport(new AttendancesImportDevice(), request()->file('file'));
		} catch (ValidationException $e) {
			$failures = $e->failures();

			$error_msg = '';
			foreach ($failures as $failure) {
				$error_msg .= '<h4>Row No -' . $failure->row() . '</h4>';
				foreach ($failure->errors() as $error) {
					$error_msg .= '<li>' . $error . '</li>';
				}
			}
			$this->setErrorMessage($error_msg);
			return back();
		}
		$this->setSuccessMessage(__('Imported Successfully'));
		return back();
	}



	public function importPost(Request $request)
	{
		if (!env('USER_VERIFIED')) {
			$this->setErrorMessage('This feature is disabled for demo!');
			return redirect()->back();
		}

		$validator = Validator::make($request->only('file'), [
			'file' => 'required',
		]);

		if ($validator->fails()) {
			$this->setErrorMessage('Excel file required');
			return back();
		}

		try {
			$file = $request->file('file');
			$spreadsheet = IOFactory::load($file->getRealPath());
			$sheet = $spreadsheet->getActiveSheet();
			$data = $sheet->toArray(null, true, true, false);
			$rawData = $sheet->toArray(null, true, false, false);

			if (empty($data) || count($data) < 2) {
				return view('timesheet.attendance.importError', [
					'error' => 'Uploaded file contains no data rows.'
				]);
			}

			// ✅ Get logged-in user and allowed college if role is 3
			$authUser = auth()->user();
			$allowedCollegeIds = [];
			if ($authUser->role_users_id == 3) {
				if (!empty($authUser->college_id)) {
					$allowedCollegeIds = array_map('trim', explode(',', (string)$authUser->college_id));
				} else {
					$authEmployee = Employee::where('id', $authUser->id)->where('is_active', 1)->first();
					if ($authEmployee && $authEmployee->college_id) {
						$allowedCollegeIds = [(string)$authEmployee->college_id];
					}
				}
			}

			$mismatchedColleges = [];
			$closedAttendances = [];
			$unmatchedStaffIds = [];
			$importedCount = 0;
			$overriddenLeaveCount = 0;

			// ✅ Closure to check for college mismatch
			$checkCollegeMismatch = function ($employee, $staffId) use ($authUser, $allowedCollegeIds, &$mismatchedColleges) {
				if ($authUser->role_users_id == 3 && !empty($allowedCollegeIds) && !in_array((string)$employee->college_id, $allowedCollegeIds)) {
					$mismatchedColleges[] = [
						'staff_id' => $staffId,
						'name' => $employee->first_name . ' ' . $employee->last_name,
						'college' => $employee->college->name ?? 'Unknown',
					];
					return true;
				}
				return false;
			};

			// Helper to strip non-printable characters, zero-width spaces, BOM, unicode NBSP, and all whitespace
			$cleanStaffCode = function ($str) {
				if ($str === null || $str === '') return '';
				$clean = preg_replace('/[\x00-\x1F\x7F\xC2\xA0\x{00A0}\x{200B}\x{FEFF}\x{FFFD}\s]+/u', '', (string)$str);
				return strtolower(trim($clean));
			};

			// Step 1: Pre-fetch all active employees and index by cleaned staff_id and name
			$allActiveEmployees = Employee::with(['college', 'officeShift'])
				->where('is_active', 1)
				->get();

			$employeesByCode = [];
			$employeesByName = [];
			foreach ($allActiveEmployees as $emp) {
				$cCode = $cleanStaffCode($emp->staff_id);
				if ($cCode !== '') {
					$employeesByCode[$cCode] = $emp;
				}
				$cName = strtolower(trim(preg_replace('/\s+/', ' ', $emp->first_name . ' ' . $emp->last_name)));
				if ($cName !== '') {
					$employeesByName[$cName] = $emp;
				}
			}

			$employeeIds = $allActiveEmployees->pluck('id')->toArray();

			// Step 2.5: PRE-FETCH CLOSED ATTENDANCE MONTHS PER EMPLOYEE (Is_checked = 1)
			$closedMonthsMap = [];
			if (!empty($employeeIds)) {
				$closedRows = DB::table('attendances')
					->whereIn('employee_id', $employeeIds)
					->where('Is_checked', 1)
					->selectRaw('employee_id, YEAR(attendance_date) as year, MONTH(attendance_date) as month')
					->groupBy('employee_id', DB::raw('YEAR(attendance_date)'), DB::raw('MONTH(attendance_date)'))
					->get();

				foreach ($closedRows as $cRow) {
					$closedMonthsMap[$cRow->employee_id . '_' . (int)$cRow->year . '_' . (int)$cRow->month] = true;
				}
			}

			// Step 3: PRE-FETCH ALL APPROVED LEAVES (Joined/Eager-loaded with LeaveType, Grouped by employee_id - No N+1)
			$approvedLeaves = leave::with('LeaveType')
				->whereIn('employee_id', $employeeIds)
				->where(function ($q) {
					$q->where('status', 'approved')
					  ->orWhere('status', 1);
				})
				->get()
				->groupBy('employee_id');

			$totalColumns = count($data[0]);

			// Pre-parse column dates from header row (Row 0)
			$columnDates = [];
			for ($col = 2; $col < $totalColumns; $col++) {
				$rawCell = $rawData[0][$col] ?? null;
				$fmtCell = $data[0][$col] ?? null;
				$parsedCarbon = $this->parseExcelHeaderDate($rawCell, $fmtCell);
				if ($parsedCarbon) {
					$columnDates[$col] = $parsedCarbon;
				}
			}

			// Step 4: Process Rows & Columns
			for ($i = 1; $i < count($data); $i++) {
				$row = $data[$i];
				$rawStaff = $row[0] ?? $rawData[$i][0] ?? '';
				if ($rawStaff === '' || $rawStaff === null) continue;

				$staffId = trim((string)$rawStaff);
				$cleanedId = $cleanStaffCode($rawStaff);
				if ($cleanedId === '') continue;

				$employee = $employeesByCode[$cleanedId] ?? null;

				// Fallback: Match by employee name from Column 1 (Emp Name) if staff_id didn't match directly
				if (!$employee && !empty($row[1])) {
					$cleanEmpName = strtolower(trim(preg_replace('/\s+/', ' ', (string)$row[1])));
					$cleanEmpNameNorm = preg_replace('/^(dr\.|dr|mr\.|mr|mrs\.|mrs|ms\.|ms)\s+/i', '', $cleanEmpName);
					$employee = $employeesByName[$cleanEmpName] ?? $employeesByName[$cleanEmpNameNorm] ?? null;
				}

				if (!$employee) {
					$unmatchedStaffIds[$staffId] = $staffId;
					continue;
				}
				if ($checkCollegeMismatch($employee, $staffId)) continue;

				$empLeaves = $approvedLeaves->get($employee->id, collect());

				for ($col = 2; $col < $totalColumns; $col++) {
					$value = trim((string)($row[$col] ?? ''));
					if ($value === '' || !isset($columnDates[$col])) continue;

					$parsedCarbon = $columnDates[$col];
					$date = $parsedCarbon->format('Y-m-d');

					// ── CHECK 0: Block upload if attendance for this month is already closed for this employee ──
					$empMonthKey = $employee->id . '_' . (int)$parsedCarbon->year . '_' . (int)$parsedCarbon->month;
					if (isset($closedMonthsMap[$empMonthKey])) {
						if (!isset($closedAttendances[$empMonthKey])) {
							$closedAttendances[$empMonthKey] = [
								'row'      => $i + 1,
								'staff_id' => $staffId,
								'name'     => $employee->first_name . ' ' . $employee->last_name,
								'month'    => $parsedCarbon->format('F Y'),
							];
						}
						continue;
					}

					// ── CHECK 1: Approved Leave check (Live Precedence) ──
					$matchedLeave = $this->isDateInLeave($date, $empLeaves);

					if ($matchedLeave) {
						// Disregard uploaded 'P' or 'A', override dynamically
						$leaveType = $matchedLeave->LeaveType;
						$shortCode = $leaveType->short_name ?? $leaveType->leave_type ?? 'L';
						$isPaid = (bool)($leaveType->paid ?? 1);

						if ($isPaid) {
							$status = "Leave";
							$clockInAmPm = '09:00 AM';
							$clockOutAmPm = '05:00 PM';
							$total_work = '08:00';
						} else {
							$status = "Leave";
							$clockInAmPm = '';
							$clockOutAmPm = '';
							$total_work = '00:00';
						}
						$early_in = $time_late = $early_leaving = $late_leaving = $overtime = '00:00';
						$overriddenLeaveCount++;
					} else {
						// ── CHECK 2: Standard Attendance Parse ('P', 'A', 'WO', 'H', etc.) ──
						$rawVal = trim((string)$value);
						// Strip unrendered control characters, UTF-8 zero-width, non-breaking spaces, and non-printable characters
						$cleanVal = preg_replace('/[^\x20-\x7E]/u', '', (string)$rawVal);
						// Normalize unicode dashes/hyphens to standard ASCII '-'
						$cleanVal = str_replace(['–', '—', '−', '‐', '‑'], '-', $cleanVal);
						$cleanVal = preg_replace('/\s*-\s*/', '-', $cleanVal);
						$cleanVal = strtoupper(trim($cleanVal));

						$clockIn = $clockOut = null;
						$clockInAmPm = $clockOutAmPm = '';
						$total_work = $early_in = $time_late = $early_leaving = $late_leaving = $overtime = '00:00';
						$status = null;

						$knownStatuses = [
							'P' => 'P', 'PRESENT' => 'P',
							'A' => 'A', 'ABSENT' => 'A',
							'WO' => 'WO-I', 'WEEK OFF' => 'WO-I', 'WEEKOFF' => 'WO-I', 'OFF DAY' => 'WO-I',
							'WO-I' => 'WO-I', 'WO-II' => 'WO-II', 'WO-III' => 'WO-III', 'WO-IV' => 'WO-IV', 'WO-V' => 'WO-V',
							'WO-1' => 'WO-I', 'WO-2' => 'WO-II', 'WO-3' => 'WO-III', 'WO-4' => 'WO-IV', 'WO-5' => 'WO-V',
							'H' => 'H', 'HOLIDAY' => 'H',
							'OD' => 'OD', 'ON DUTY' => 'OD',
							'CL' => 'CL', 'ML' => 'ML', 'EL' => 'EL', 'L' => 'L', 'LEAVE' => 'L',
							'SL' => 'SL', 'SV' => 'SV', 'WV' => 'WV', 'HL' => 'HL', 'PH' => 'PH', 'DL' => 'DL', 'CO' => 'CO',
							'NA' => 'NA'
						];

						if (isset($knownStatuses[$cleanVal])) {
							$status = $knownStatuses[$cleanVal];
						} else {
							$parts = preg_split("/\r\n|\n|\r/", $rawVal);
							$parts = array_filter(array_map('trim', $parts));
							if (count($parts) === 2) {
								[$clockIn, $clockOut] = array_values($parts);
								$status = 'P';
							} elseif (count($parts) === 1) {
								$clockIn = reset($parts);
								$status = 'P';
							} else {
								$status = $cleanVal;
							}
						}

						$office_shift = $employee->officeShift;
						if ($office_shift && $status === 'P') {
							try {
								$shiftIn = Carbon::parse(Carbon::createFromFormat('h:iA', $office_shift->shift_in)->format('H:i'));
								$shiftOut = Carbon::parse(Carbon::createFromFormat('h:iA', $office_shift->shift_out)->format('H:i'));

								if (!empty($clockIn)) {
									$clockInTime = Carbon::parse($clockIn);
									$clockInAmPm = $clockInTime->format('h:i A');
									$time_late = $clockInTime > $shiftIn ? $clockInTime->diff($shiftIn)->format('%H:%I') : '00:00';
									$early_in = $clockInTime < $shiftIn ? $shiftIn->diff($clockInTime)->format('%H:%I') : '00:00';
								}

								if (!empty($clockOut)) {
									$clockOutTime = Carbon::parse($clockOut);
									$clockOutAmPm = $clockOutTime->format('h:i A');

									if (!empty($clockIn)) {
										$workDuration = $clockOutTime->diff($clockInTime);
										$total_work = $workDuration->format('%H:%I');
										$minutes = ($workDuration->h * 60) + $workDuration->i;

										if ($minutes > 480) {
											$overtimeMinutes = $minutes - 480;
											$overtime = sprintf('%02d:%02d', floor($overtimeMinutes / 60), $overtimeMinutes % 60);
										}
									}

									$early_leaving = $clockOutTime < $shiftOut ? $shiftOut->diff($clockOutTime)->format('%H:%I') : '00:00';
									$late_leaving = $clockOutTime > $shiftOut ? $clockOutTime->diff($shiftOut)->format('%H:%I') : '00:00';
								}
							} catch (\Exception $e) {
								// Fallback if shift format is non-standard
							}
						}
					}

					// ── CHECK 3: Idempotent updateOrCreate (Seamless Re-import Support) ──
					Attendance::updateOrCreate(
						[
							'employee_id'     => $employee->id,
							'attendance_date' => $date,
						],
						[
							'staff_id'          => $employee->staff_id ?? $staffId,
							'clock_in'          => $clockInAmPm,
							'clock_out'         => $clockOutAmPm,
							'attendance_status' => $status,
							'Is_checked'        => 0,
							'early_in'          => $early_in,
							'time_late'         => $time_late,
							'early_leaving'     => $early_leaving,
							'late_leaving'      => $late_leaving,
							'overtime'          => $overtime,
							'total_work'        => $total_work,
						]
					);

					$importedCount++;
				}
			}

			// ❌ If there are mismatched colleges
			if (!empty($mismatchedColleges)) {
				return view('timesheet.attendance.importError', [
					'unauthorized' => $mismatchedColleges,
					'closed_attendances' => array_values($closedAttendances),
				]);
			}

			// ✅ Success response (possibly with some closed employees skipped)
			if ($importedCount > 0) {
				return view('timesheet.attendance.importError', [
					'success' => "Attendance imported/updated successfully. {$importedCount} records processed ({$overriddenLeaveCount} approved leave overrides applied).",
					'duplicates' => [],
					'closed_attendances' => array_values($closedAttendances),
				]);
			}

			// ❌ All employees in the file had closed attendance for that month
			if (!empty($closedAttendances)) {
				return view('timesheet.attendance.importError', [
					'error' => 'Attendance cannot be uploaded because attendance for this month is already closed for the employee(s) listed below.',
					'closed_attendances' => array_values($closedAttendances),
				]);
			}

			if (!empty($unmatchedStaffIds)) {
				return view('timesheet.attendance.importError', [
					'error' => 'No active employee found matching the Staff ID(s) in the uploaded file: ' . implode(', ', array_slice($unmatchedStaffIds, 0, 15))
				]);
			}

			return view('timesheet.attendance.importError', [
				'error' => 'No valid attendance data found in the uploaded file.'
			]);

		} catch (\Exception $e) {
			return view('timesheet.attendance.importError', [
				'error' => $e->getMessage()
			]);
		}
	}

	/**
	 * Parse an Excel header cell into a Carbon date instance.
	 * Handles Excel numeric serial dates (e.g. 45705), dd-mm-yyyy, dd/mm/yyyy, mm-dd-yy, and yyyy-mm-dd.
	 */
	protected function parseExcelHeaderDate($rawCell, $formattedCell): ?Carbon
	{
		if ($rawCell !== null && $rawCell !== '' && is_numeric($rawCell) && (float)$rawCell > 20000 && (float)$rawCell < 100000) {
			try {
				return Carbon::instance(\PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject((float)$rawCell))->startOfDay();
			} catch (\Exception $e) {
				// Fall through to string parsing
			}
		}

		$str = trim((string)($formattedCell ?? $rawCell ?? ''));
		if ($str === '') {
			return null;
		}

		$clean = str_replace(['/', '.'], '-', $str);

		// Match YYYY-MM-DD
		if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $clean, $m)) {
			try {
				return Carbon::createFromDate((int)$m[1], (int)$m[2], (int)$m[3])->startOfDay();
			} catch (\Exception $e) {
				return null;
			}
		}

		// Match DD-MM-YYYY or MM-DD-YYYY
		if (preg_match('/^(\d{1,2})-(\d{1,2})-(\d{4})$/', $clean, $m)) {
			$p1 = (int)$m[1];
			$p2 = (int)$m[2];
			$year = (int)$m[3];
			try {
				if ($p2 > 12 && $p1 <= 12) {
					return Carbon::createFromDate($year, $p1, $p2)->startOfDay();
				}
				return Carbon::createFromDate($year, $p2, $p1)->startOfDay();
			} catch (\Exception $e) {
				return null;
			}
		}

		// Match DD-MM-YY or MM-DD-YY (2-digit year)
		if (preg_match('/^(\d{1,2})-(\d{1,2})-(\d{2})$/', $clean, $m)) {
			$p1 = (int)$m[1];
			$p2 = (int)$m[2];
			$year = 2000 + (int)$m[3];
			try {
				if ($p2 > 12 && $p1 <= 12) {
					return Carbon::createFromDate($year, $p1, $p2)->startOfDay();
				}
				return Carbon::createFromDate($year, $p2, $p1)->startOfDay();
			} catch (\Exception $e) {
				return null;
			}
		}

		try {
			return Carbon::parse($clean)->startOfDay();
		} catch (\Exception $e) {
			return null;
		}
	}

	/**
	 * Check if a date falls within any approved leaves of an employee.
	 * Supports single date, comma-separated dates, and date ranges (start_date to end_date).
	 *
	 * @param string $targetDate Y-m-d format
	 * @param \Illuminate\Support\Collection $employeeLeaves
	 * @return \App\Models\leave|null
	 */
	public function isDateInLeave(string $targetDate, $employeeLeaves): ?leave
	{
		if (!$employeeLeaves || $employeeLeaves->isEmpty()) {
			return null;
		}

		try {
			$target = Carbon::parse(str_replace('/', '-', $targetDate))->startOfDay();
		} catch (\Exception $e) {
			return null;
		}

		foreach ($employeeLeaves as $leave) {
			// Use getRawOriginal to bypass any Model Accessors that format the date string
			$rawStart = $leave->getRawOriginal('start_date') ?: $leave->start_date;
			$rawEnd = $leave->getRawOriginal('end_date') ?: $leave->end_date;

			if (empty($rawStart)) {
				continue;
			}

			// Case A: Comma-Separated Dates (e.g., "2026-10-10, 2026-10-12, 2026-10-15")
			if (str_contains($rawStart, ',')) {
				$dates = array_map('trim', explode(',', $rawStart));
				foreach ($dates as $d) {
					try {
						if (Carbon::parse(str_replace('/', '-', $d))->isSameDay($target)) {
							return $leave;
						}
					} catch (\Exception $e) {
						continue;
					}
				}
				continue;
			}

			// Case B: Continuous Date Range (start_date to end_date)
			if (!empty($rawEnd)) {
				try {
					$start = Carbon::parse(str_replace('/', '-', $rawStart))->startOfDay();
					$end = Carbon::parse(str_replace('/', '-', $rawEnd))->endOfDay();

					if ($target->betweenIncluded($start, $end)) {
						return $leave;
					}
				} catch (\Exception $e) {
					continue;
				}
			} else {
				// Case C: Single Discrete Date
				try {
					if (Carbon::parse(str_replace('/', '-', $rawStart))->isSameDay($target)) {
						return $leave;
					}
				} catch (\Exception $e) {
					continue;
				}
			}
		}

		return null;
	}

	/**
	 * Enforce display priority helper:
	 * Priority 1: Holiday ('H')
	 * Priority 2: Approved Leave (Live check, LP/LUP, calculate +480 mins, skip checking direct table record)
	 * Priority 3: Database attendance record.
	 *
	 * @param string $date Y-m-d
	 * @param int $employeeId
	 * @param \Illuminate\Support\Collection $holidays
	 * @param \Illuminate\Support\Collection $approvedLeaves
	 * @param \App\Models\Attendance|null $dbAttendance
	 * @return array
	 */
	public function resolveLeaveAttendanceDisplay(
		string $date,
		int $employeeId,
		$holidays,
		$approvedLeaves,
		?Attendance $dbAttendance = null
	): array {
		$target = Carbon::parse($date)->startOfDay();

		// Priority 1: Holiday Check
		$holiday = $holidays->first(function ($h) use ($target) {
			$hStart = Carbon::parse($h->start_date)->startOfDay();
			$hEnd = Carbon::parse($h->end_date ?? $h->start_date)->endOfDay();
			return $target->betweenIncluded($hStart, $hEnd);
		});

		if ($holiday) {
			return [
				'status'        => 'H',
				'display'       => 'Holiday',
				'worked_minutes'=> 0,
				'clock_in'      => '---',
				'clock_out'     => '---',
				'source'        => 'HOLIDAY',
			];
		}

		// Priority 2: Live Approved Leave (Precedence over DB)
		$matchedLeave = $this->isDateInLeave($date, $approvedLeaves);
		if ($matchedLeave) {
			$leaveType = $matchedLeave->LeaveType;
			$code = $leaveType->short_name ?? $leaveType->leave_type ?? 'L';
			$isPaid = (bool)($leaveType->paid ?? 1);

			$status = "Leave";
			$workedMinutes = $isPaid ? 480 : 0; // +480 minutes (8 hrs) for paid leave

			return [
				'status'        => $status,
				'display'       => $status,
				'worked_minutes'=> $workedMinutes,
				'clock_in'      => $isPaid ? '09:00 AM' : '---',
				'clock_out'     => $isPaid ? '05:00 PM' : '---',
				'source'        => 'LIVE_LEAVE',
			];
		}

		// Priority 3: Database Attendance Record
		if ($dbAttendance) {
			$minutes = 0;
			if (!empty($dbAttendance->total_work) && $dbAttendance->total_work !== '00:00') {
				sscanf($dbAttendance->total_work, '%d:%d', $hrs, $mins);
				$minutes = ($hrs * 60) + $mins;
			}

			return [
				'status'        => $dbAttendance->attendance_status,
				'display'       => $dbAttendance->attendance_status,
				'worked_minutes'=> $minutes,
				'clock_in'      => $dbAttendance->clock_in ?? '---',
				'clock_out'     => $dbAttendance->clock_out ?? '---',
				'source'        => 'DATABASE',
			];
		}

		return [
			'status'        => 'A',
			'display'       => 'Absent',
			'worked_minutes'=> 0,
			'clock_in'      => '---',
			'clock_out'     => '---',
			'source'        => 'DEFAULT',
		];
	}




	protected function MonthlyTotalWorked($month_year, $employeeId)
	{
		$year = date('Y', strtotime($month_year));
		$month = date('m', strtotime($month_year));

		$total = 0;

		$att = Employee::with(['employeeAttendance' => function ($query) use ($year, $month) {
			$query->whereYear('attendance_date', $year)->whereMonth('attendance_date', $month);
		}])
			->select('id', 'company_id', 'first_name', 'last_name', 'office_shift_id')
			->whereId($employeeId)
			->get();

		//$count = count($att[0]->employeeAttendance);
		// return $att[0]->employeeAttendance[0]->total_work;

		foreach ($att[0]->employeeAttendance as $key => $a) {
			// return $att[0]->employeeAttendance[1]->total_work;
			// return $a->total_work;
			sscanf($a->total_work, '%d:%d', $hour, $min);
			$total += $hour * 60 + $min;
		}

		if ($h = floor($total / 60)) {
			$total %= 60;
		}
		$sum_total = sprintf('%02d:%02d', $h, $total);

		return $sum_total;
	}
}
