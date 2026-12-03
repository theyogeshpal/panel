<?php

namespace App\Imports;

use App\Models\College;
use App\Models\Employee;
use App\Models\User;
use App\Models\company;
use App\Models\department;
use App\Models\designation;
use App\Models\EmployeeType;
use App\Models\Country;
use App\Models\Discipline;
use App\Models\office_shift;
use App\Models\status;
use Spatie\Permission\Models\Role;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Maatwebsite\Excel\Concerns\Importable;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Illuminate\Validation\Rule;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;

class UsersImport implements ToModel, WithHeadingRow, ShouldQueue, WithChunkReading, WithBatchInserts, WithValidation, SkipsEmptyRows
{
    /**
     * @param array $row
     *
     * @return \Illuminate\Database\Eloquent\Model|null
     */

    use Importable;

    protected $logged_user;
    protected $user_college_id;

    public function __construct()
    {
        $this->logged_user = auth()->user();

        if ($this->logged_user->role_users_id == 3) {
            $employee = Employee::where('id', $this->logged_user->id)->where('is_active', 1)->first();
            $this->user_college_id = $employee ? $employee->college_id : null;
        }
    }


    public function model(array $row)
    {
        if (empty(array_filter($row, function ($value) {
            return !is_null($value) && trim($value) !== '';
        }))) {
            return null;
        }

        // dd($row);
        $college_name             =  $row['institutecollegeuniversity_name'];
        $department_name          =  $row['department_name'];
        $designation_name         =  $row['designation_name'];
        $shift_name               =  $row['office_shift_name'];
        $role_name                =  'EMPLOYEE';
        $employee_category        =  $row['employee_category'];
        $title                    =  $row['title'];
        $nature_of_employment     =  $row['nature_of_employment'];
        $discipline               =  $row['discipline'];
        $religion                 =  $row['religion'];

        $employee_category_data = DB::table('employee_types')->where('name', $employee_category)->select('id')->first();
        $title_data = DB::table('name_prefixes')->where('prefix_name', $title)->select('id')->first();
        $college = College::where('name', $college_name)->select('id')->first();


        $department = department::where('department_name', $department_name)->where('college_id', $college->id)->select('id')->first();
        $designation = designation::where('designation_name', $designation_name)->select('id')->first();
        $office_shift = office_shift::where('shift_name', $shift_name)->select('id')->first();
        $role = Role::where('name', $role_name)->select('id')->first();

        $nature_of_employment_id = DB::table('statuses')->where('status_title', $nature_of_employment)->select('id')->first();

        $discipline_id = Discipline::where('discipline_name', $discipline)->first();
        $religion_id = DB::table('religion')->where('name', $religion)->first();

        // dd($nature_of_employment_id);



       


        // Get employee_type and status_id from request
        $employee_type = $employee_category_data->id;
        $status_id = $nature_of_employment_id->id;

        // Fetch from statuses table
        $status_data = Status::where('employee_type_id', $employee_type)
            ->where('id', $status_id)
            ->first();

        if ($status_data) {
            $retirement_value = $status_data->retirement_year; // Example: 500
            $unit = strtolower($status_data->year); // Example: 'day', 'month', 'year'

            // Joining / Date of Birth
            $joining_date = Carbon::parse($row['date_of_birth']); // Example: 2025-01-12

            // Apply duration safely based on the unit
            switch ($unit) {
                case 'day':
                    $exit_date = $joining_date->copy()->addDays($retirement_value);
                    break;
                case 'month':
                    $exit_date = $joining_date->copy()->addMonths($retirement_value);
                    break;
                case 'year':
                    $exit_date = $joining_date->copy()->addYears($retirement_value);
                    break;
                default:
                    $exit_date = null; // handle unknown unit
            }

            // ------------------------------
            // Apply special retirement date rule
            // ------------------------------
            if ($exit_date) {
                $day = $exit_date->day;

                if ($day == 1) {
                    // If day = 1, previous month last date
                    $exit_date = $exit_date->subMonth()->endOfMonth();
                } else {
                    // If day >= 2, same month last date
                    $exit_date = $exit_date->endOfMonth();
                }

                $formatted_exit_date = $exit_date->format('Y-m-d');
            } else {
                $formatted_exit_date = null;
            }
        } else {
            $formatted_exit_date = null;
        }

        // $formatted_exit_date now contains the final retirement date




        $user = User::create([
            'first_name' => $row['first_name'],
            'last_name' => $row['last_name'],
            'username' => $row['uid_unique_identity'],
            'email' => $row['email'],
            'password' => Hash::make($row['password']),
            'role_users_id' => $role->id,
            'is_active' => 1,
        ]);



        // 👉 Fix: This code now executes
        if ($employee_category_data->id == 1) {

            $disciplines = (array) $discipline_id->id;
            $ids_csv = implode(',', $disciplines);

            DB::table('employee_specialization')
                ->updateOrInsert(
                    ['employee_id' => $user->id],
                    [
                        'employee_id' => $user->id,
                        'discipline_id' => $ids_csv,
                        'updated_at' => now(),
                        'created_at' => now()
                    ]
                );
        }



        return new Employee([

            'id' => $user->id,
            'employee_type_id' => $employee_category_data->id,
            'prefix_id' => $title_data->id,
            'first_name' => $row['first_name'],
            'last_name' => $row['last_name'],
            'father_name' => $row['father_name'],
            'mother_name' => $row['mother_name'],
            'staff_id' => $row['uid_unique_identity'],
            'email' => $row['email'],
            'contact_no' => $row['mobile_no'],
            'date_of_birth' => $row['date_of_birth'],
            'place_of_birth' => $row['place_of_birth'],
            'gender' => $row['gender'],
            'college_id' => $college->id,
            'department_id' => $department->id,
            'designation_id' => $designation->id,
            'office_shift_id' => $office_shift->id,
            'joining_date' => $row['joining_date'],
            'exit_date' => $formatted_exit_date,
            'role_users_id' => $role->id,
            'status_id' => $nature_of_employment_id->id,

            'group_name' => $row['group'],
            'marital_status' => $row['marital_status'],
            'adhar_number' => $row['aadhaar_number'],
            'pan_number' => $row['pan_number'],
            'epic_no' => $row['epic_no'],
            'height' => $row['height'],
            'blood_group' => $row['blood_group'],
            'identification1' => $row['personal_mark_of_identification_1'],
            'identification2' => $row['personal_mark_of_identification_2'],
            'nationality' => $row['nationality'],
            'discipline' =>  $discipline_id->id ?? null,
            'religion_id' => $religion_id->id,
            'goverment_varical_allowted' => $row['goverment_vehicle_alloted'],
            'marriege_registration_no' => $row['marriage_registration_number'],
            'marriege_registration_date' => $row['marriage_registration_date'],

            'is_active' => 1,
        ]);
    }

    public function rules(): array
    {
        // dd(request()->all());
        return [
            'employee_category' => 'required|exists:employee_types,name',
            'title' => 'required|exists:name_prefixes,prefix_name',
            'first_name' => 'required',
            'last_name' => 'required',
            'father_name' => 'required',
            'mother_name' => 'required',
            'email'    => 'required|email|unique:users',
            'mobile_no' => 'required',
            'date_of_birth' => 'required|dateformat:' . env('Date_Format'),
            'gender' => 'required',
            // 'institutecollegeuniversity_name'=> 'required|exists:colleges,name',
            'institutecollegeuniversity_name' => [
                'required',
                'exists:colleges,name',
                function ($attribute, $value, $fail) {
                    $college = College::where('name', $value)->first();

                    if (!$college) {
                        return; // already handled by exists rule
                    }

                    if ($this->logged_user->role_users_id == 3 && $college->id != $this->user_college_id) {
                        $assignedCollege = College::find($this->user_college_id);
                        $fail("You can only import for your assigned college: '{$assignedCollege->name}', but found '{$value}' in Excel.");
                    }
                },
            ],
            'department_name' => 'required|exists:departments,department_name',
            'designation_name' => 'required|exists:designations,designation_name',
            'office_shift_name' => 'required|exists:office_shifts,shift_name',
            // 'role_name'=> 'required|exists:roles,name',
            // 			'role_name' => [
            // 					'required',
            // 					'exists:roles,name',
            // 					function ($attribute, $value, $fail) {
            // 						if ($value === 'admin') {
            // 							$fail('The selected role is not allowed.');
            // 						}
            // 					},
            // 				],
            'nature_of_employment' => 'required|exists:statuses,status_title',
            'uid_unique_identity' => ['required', Rule::unique('employees', 'staff_id')],
            'password' => 'required|min:4',
            'joining_date' => 'required|dateformat:' . env('Date_Format'),


            'group' => 'required',
            'aadhaar_number' => 'required',
            'pan_number' => 'required',
            'epic_no' => 'required',
            'height' => 'required',
            'blood_group' => 'required',
            'personal_mark_of_identification_1' => 'required',
            'personal_mark_of_identification_2' => 'nullable',
            'nationality' => 'required',
            'discipline' => 'nullable|exists:disciplines,discipline_name',
            'religion' => 'required|exists:religion,name',
            'goverment_vehicle_alloted' => 'required',

            'marriage_registration_number' => 'nullable',
            'marriage_registration_date' => 'nullable|dateformat:' . env('Date_Format'),
        ];
    }

    public function customValidationMessages()
    {
        return [
            'institutecollegeuniversity_name.exists' => 'The selected college does not exist in the system.',
        ];
    }

    public function chunkSize(): int
    {
        return 500;
    }

    public function batchSize(): int
    {
        return 1000;
    }

    public function prepareForValidation($data, $index)
    {
        foreach ($data as $key => $value) {
            if (is_string($value)) {
                $data[$key] = trim($value);
            }

            // Check specific fields and convert if numeric
            if (in_array($key, ['date_of_birth', 'joining_date', 'marriege_registration_date']) && is_numeric($value)) {
                try {
                    $data[$key] = \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject($value)->format('d-m-Y');
                } catch (\Exception $e) {
                    // Optional error handling or keep as-is
                }
            }
        }

        return $data;
    }
}
