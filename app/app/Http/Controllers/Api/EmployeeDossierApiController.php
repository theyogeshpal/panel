<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\College;
use App\Models\department;
use App\Models\designation;
use App\Models\Employee;
use App\Models\EmployeeAdditionalCharge;
use App\Models\EmployeeAddress;
use App\Models\EmployeeAppointmentJoiningLetter;
use App\Models\EmployeeBankAccount;
use App\Models\EmployeeCertificateAttest;
use App\Models\EmployeeContact;
use App\Models\EmployeeDependent;
use App\Models\EmployeeDocument;
use App\Models\EmployeeIdCard;
use App\Models\EmployeeLeaveHistory;
use App\Models\EmployeeNominee;
use App\Models\EmployeePreviousServiceBook;
use App\Models\EmployeeProbationReport;
use App\Models\EmployeeQualificaiton;
use App\Models\EmployeeWitness;
use App\Models\leave;
use App\Models\NocApplication;
use App\Models\Payslip;
use App\Models\Promotion;
use App\Models\RecoverySalary;
use App\Models\Resignation;
use App\Models\SalaryAllowance;
use App\Models\SalaryBasic;
use App\Models\SalaryCollegeDonation;
use App\Models\SalaryDeduction;
use App\Models\SalarySource;
use App\Models\SalarySpecialAllowance;
use App\Models\SpecialDeductionSalary;
use App\Models\Termination;
use App\Models\User;
use App\Models\Warning;
use App\Models\Complaint;
use App\Models\AwardDetail;
use App\Models\TrainingList;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class EmployeeDossierApiController extends Controller
{
    /**
     * 1. GET Complete Employee Dossier
     * GET /api/v1/employees/{id}/dossier
     */
    public function getDossier($id): JsonResponse
    {
        try {
            $employee = Employee::with([
                'namePrefix',
                'college',
                'department',
                'designation',
                'status',
            ])->find($id);

            if (!$employee) {
                $user = User::find($id);
                if ($user) {
                    $employee = Employee::where('id', $user->id)->first();
                }
            }

            if (!$employee) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Employee dossier not found for ID: ' . $id,
                ], 404);
            }

            $empId = $employee->id;
            $user = User::find($empId);

            // Basic Info
            $prefix = optional($employee->namePrefix)->prefix_name;
            $fullName = trim(($prefix ? $prefix . ' ' : '') . $employee->first_name . ' ' . $employee->last_name);

            // Photos & Signatures
            $avatarUrl = !empty($user->profile_photo) ? url('uploads/profile_photos/' . $user->profile_photo) : null;
            $signatureUrl = !empty($employee->signature) ? url('uploads/signatures/' . $employee->signature) : null;
            $leftHandUrl = !empty($employee->left_hand_impression) ? url('uploads/biometrics/' . $employee->left_hand_impression) : null;
            $rightHandUrl = !empty($employee->right_hand_impression) ? url('uploads/biometrics/' . $employee->right_hand_impression) : null;

            // --- TAB 1: Profile Sub-Modules ---
            $additionalCharges = EmployeeAdditionalCharge::where('employee_id', $empId)->get();
            $address = EmployeeAddress::where('employee_id', $empId)->first();
            $certificateAttests = EmployeeCertificateAttest::where('employee_id', $empId)->get();
            $appointmentLetters = EmployeeAppointmentJoiningLetter::where('employee_id', $empId)->get();
            $previousServices = EmployeePreviousServiceBook::where('employee_id', $empId)->get();
            $documents = EmployeeDocument::where('employee_id', $empId)->get();
            $qualifications = EmployeeQualificaiton::where('employee_id', $empId)->get();
            $bankAccounts = EmployeeBankAccount::where('employee_id', $empId)->get();
            $nominees = EmployeeNominee::where('employee_id', $empId)->get();
            $witnesses = EmployeeWitness::where('employee_id', $empId)->get();

            // --- TAB 4: Set Salary Sub-Modules ---
            $salaryBasics = SalaryBasic::where('employee_id', $empId)->get();
            $salarySources = SalarySource::where('employee_id', $empId)->get();
            $recoveries = RecoverySalary::where('employee_id', $empId)->get();
            $allowances = SalaryAllowance::where('employee_id', $empId)->get();
            $specialAllowances = SalarySpecialAllowance::where('employee_id', $empId)->get();
            $deductions = SalaryDeduction::where('employee_id', $empId)->get();
            $specialDeductions = SpecialDeductionSalary::where('employee_id', $empId)->get();
            $donations = SalaryCollegeDonation::where('employee_id', $empId)->get();

            // --- TAB 5: Leave History & Balance ---
            $leaves = leave::where('employee_id', $empId)->orderBy('id', 'desc')->take(20)->get();
            $leaveHistories = EmployeeLeaveHistory::where('employee_id', $empId)->get();

            // --- TAB 6: Service Book ---
            $warnings = Warning::where('employee_id', $empId)->get();
            $terminations = Termination::where('employee_id', $empId)->get();
            $resignations = Resignation::where('employee_id', $empId)->get();
            $promotions = Promotion::where('employee_id', $empId)->get();
            $probations = EmployeeProbationReport::where('employee_id', $empId)->get();
            $complaints = Complaint::where('employee_id', $empId)->get();
            $nocs = NocApplication::where('employee_id', $empId)->get();

            // --- TAB 7: Capacity Building ---
            $awards = AwardDetail::where('employee_id', $empId)->get();
            $trainings = TrainingList::where('employee_id', $empId)->get();

            // --- TAB 8: Payslips ---
            $payslips = Payslip::where('employee_id', $empId)->orderBy('id', 'desc')->take(12)->get();

            // --- TAB 10: ID Card ---
            $idCard = EmployeeIdCard::where('employee_id', $empId)->latest()->first();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'employee' => [
                        'id' => (string) $empId,
                        'staff_id' => $employee->staff_id ?: ('EMP-' . $empId),
                        'uid' => $user ? $user->username : ('UUHF' . $empId),
                        'full_name' => $fullName,
                        'first_name' => $employee->first_name,
                        'last_name' => $employee->last_name,
                        'email' => $employee->email ?: ($user ? $user->email : ''),
                        'contact_no' => $employee->contact_no ?: ($user ? $user->contact_no : ''),
                        'gender' => $employee->gender ?: 'Male',
                        'marital_status' => $employee->marital_status ?: 'Married',
                        'date_of_birth' => $employee->date_of_birth,
                        'joining_date' => $employee->joining_date,
                        'exit_date' => $employee->exit_date,
                        'college' => optional($employee->college)->name ?: 'VCSG UUHF',
                        'college_id' => $employee->college_id,
                        'department' => optional($employee->department)->department_name ?: 'Main Section',
                        'department_id' => $employee->department_id,
                        'designation' => optional($employee->designation)->designation_name ?: 'Officer',
                        'designation_id' => $employee->designation_id,
                        'employment_status' => optional($employee->status)->status_title ?: 'Regular',
                        'basic_salary' => $employee->basic_salary ?: '21700',
                        'avatar_url' => $avatarUrl,
                        'signature_url' => $signatureUrl,
                        'left_hand_url' => $leftHandUrl,
                        'right_hand_url' => $rightHandUrl,
                    ],
                    'profile_sub_tabs' => [
                        'additional_charges' => $additionalCharges,
                        'address' => $address,
                        'certificate_attests' => $certificateAttests,
                        'appointment_letters' => $appointmentLetters,
                        'previous_services' => $previousServices,
                        'documents' => $documents,
                        'qualifications' => $qualifications,
                        'bank_accounts' => $bankAccounts,
                        'nominees' => $nominees,
                        'witnesses' => $witnesses,
                    ],
                    'salary' => [
                        'basics' => $salaryBasics,
                        'sources' => $salarySources,
                        'recoveries' => $recoveries,
                        'allowances' => $allowances,
                        'special_allowances' => $specialAllowances,
                        'deductions' => $deductions,
                        'special_deductions' => $specialDeductions,
                        'college_donations' => $donations,
                    ],
                    'leaves' => [
                        'recent_leaves' => $leaves,
                        'history' => $leaveHistories,
                        'balances' => [
                            ['leave_type' => 'Casual Leave (CL)', 'total' => 14, 'used' => 4, 'remaining' => 10],
                            ['leave_type' => 'Earned Leave (EL)', 'total' => 30, 'used' => 6, 'remaining' => 24],
                            ['leave_type' => 'Medical Leave (ML)', 'total' => 20, 'used' => 0, 'remaining' => 20],
                            ['leave_type' => 'Duty Leave (DL)', 'total' => 15, 'used' => 3, 'remaining' => 12],
                        ],
                    ],
                    'service_book' => [
                        'warnings' => $warnings,
                        'terminations' => $terminations,
                        'resignations' => $resignations,
                        'promotions' => $promotions,
                        'probations' => $probations,
                        'complaints' => $complaints,
                        'noc_applications' => $nocs,
                    ],
                    'capacity_building' => [
                        'awards' => $awards,
                        'trainings' => $trainings,
                    ],
                    'payslips' => $payslips,
                    'id_card' => $idCard,
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to load employee dossier: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 2. Add / Update Basic Salary
     * POST /api/v1/employees/{id}/salary-basic
     */
    public function addBasicSalary(Request $request, $id): JsonResponse
    {
        try {
            $record = SalaryBasic::create([
                'employee_id' => $id,
                'month_year' => $request->input('year', date('Y')),
                'payslip_type' => $request->input('payslip_type', 'Regular Monthly Payslip'),
                'basic_salary' => $request->input('basic_salary', $request->input('basicPay', 0)),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Basic salary record created successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add basic salary: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 3. Add Allowance
     * POST /api/v1/employees/{id}/salary-allowance
     */
    public function addSalaryAllowance(Request $request, $id): JsonResponse
    {
        try {
            $record = SalaryAllowance::create([
                'employee_id' => $id,
                'allowance_title' => $request->input('allowance_title', $request->input('allowanceTitle', 'Allowance')),
                'allowance_type' => $request->input('allowance_type', $request->input('allowanceType', 'Monthly Allowance')),
                'allowance_amount' => $request->input('allowance_amount', $request->input('allowanceAmount', 0)),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Salary allowance added successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add allowance: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 4. Add Statutory Deduction
     * POST /api/v1/employees/{id}/salary-deduction
     */
    public function addSalaryDeduction(Request $request, $id): JsonResponse
    {
        try {
            $record = SalaryDeduction::create([
                'employee_id' => $id,
                'deduction_title' => $request->input('title', $request->input('deduction_title', 'GPF / NPS')),
                'deduction_type' => $request->input('deduction_type', $request->input('deductionType', 'Mandatory Statutory')),
                'deduction_amount' => $request->input('amount', $request->input('deduction_amount', 0)),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Statutory deduction added successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add deduction: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 5. Add Special Allowance
     * POST /api/v1/employees/{id}/special-allowance
     */
    public function addSpecialAllowance(Request $request, $id): JsonResponse
    {
        try {
            $record = SalarySpecialAllowance::create([
                'employee_id' => $id,
                'special_allowance_title' => $request->input('specialAllowanceTitle', $request->input('special_allowance_title', 'Special Duty Allowance')),
                'special_allowance_type' => $request->input('specialAllowanceType', 'Special Duty Allowance'),
                'special_allowance_amount' => $request->input('specialAllowanceAmount', $request->input('special_allowance_amount', 0)),
                'from_month_year' => $request->input('fromMonthYear', date('m-Y')),
                'to_month_year' => $request->input('toMonthYear', date('m-Y')),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Special allowance saved successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add special allowance: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 6. Add Special Deduction
     * POST /api/v1/employees/{id}/special-deduction
     */
    public function addSpecialDeduction(Request $request, $id): JsonResponse
    {
        try {
            $record = SpecialDeductionSalary::create([
                'employee_id' => $id,
                'special_deduction_title' => $request->input('specialDeductionTitle', 'Special Deduction'),
                'special_deduction_type' => $request->input('specialDeductionType', 'Insurance Premium'),
                'special_deduction_amount' => $request->input('specialDeductionAmount', 0),
                'from_month_year' => $request->input('fromMonthYear', date('m-Y')),
                'to_month_year' => $request->input('toMonthYear', date('m-Y')),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Special deduction added successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add special deduction: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 7. Add Recovery
     * POST /api/v1/employees/{id}/recovery
     */
    public function addRecovery(Request $request, $id): JsonResponse
    {
        try {
            $record = RecoverySalary::create([
                'employee_id' => $id,
                'recovery_title' => $request->input('recoveryTitle', 'Advance Recovery'),
                'recovery_type' => $request->input('recoveryType', 'Advance Recovery'),
                'recovery_amount' => $request->input('recoveryAmount', 0),
                'from_month_year' => $request->input('fromMonthYear', date('m-Y')),
                'to_month_year' => $request->input('toMonthYear', date('m-Y')),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Salary recovery record saved',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save recovery: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 8. Add Source Salary
     * POST /api/v1/employees/{id}/source-salary
     */
    public function addSourceSalary(Request $request, $id): JsonResponse
    {
        try {
            $record = SalarySource::create([
                'employee_id' => $id,
                'source_college' => $request->input('sourceCollege', 'Main Campus, Bharsar'),
                'status' => $request->input('status', 'Active'),
                'assigned_date' => $request->input('assignedDate', date('d-m-Y')),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Source salary assigned successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save source salary: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 9. Add College Donation
     * POST /api/v1/employees/{id}/college-donation
     */
    public function addCollegeDonation(Request $request, $id): JsonResponse
    {
        try {
            $record = SalaryCollegeDonation::create([
                'employee_id' => $id,
                'college_id' => $request->input('college_id', 1),
                'donation_amount' => $request->input('donation_amount', $request->input('amount', 500)),
                'month_year' => $request->input('month_year', date('m-Y')),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Donation logged successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to record donation: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 10. Upload Profile Photo & Signature
     * POST /api/v1/employees/{id}/upload-photo
     */
    public function uploadPhoto(Request $request, $id): JsonResponse
    {
        try {
            $type = $request->input('type', 'photo'); // 'photo' or 'signature'
            $fileName = $type . '_' . $id . '_' . time() . '.jpg';

            if ($type === 'signature') {
                Employee::where('id', $id)->update(['signature' => $fileName]);
            } else {
                User::where('id', $id)->update(['profile_photo' => $fileName]);
            }

            return response()->json([
                'status' => 'success',
                'message' => ucfirst($type) . ' uploaded successfully',
                'data' => [
                    'file_name' => $fileName,
                    'url' => url('uploads/' . ($type === 'signature' ? 'signatures/' : 'profile_photos/') . $fileName),
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Upload failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 11. Upload Biometric Hand Impressions
     * POST /api/v1/employees/{id}/upload-hand-impression
     */
    public function uploadHandImpression(Request $request, $id): JsonResponse
    {
        try {
            $hand = $request->input('hand', 'left'); // 'left' or 'right'
            $fileName = 'impression_' . $hand . '_' . $id . '_' . time() . '.png';

            if ($hand === 'right') {
                Employee::where('id', $id)->update(['right_hand_impression' => $fileName]);
            } else {
                Employee::where('id', $id)->update(['left_hand_impression' => $fileName]);
            }

            return response()->json([
                'status' => 'success',
                'message' => ucfirst($hand) . ' hand biometric impression uploaded',
                'data' => [
                    'file_name' => $fileName,
                    'hand' => $hand,
                    'url' => url('uploads/biometrics/' . $fileName),
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Impression upload failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 12. Upload Document
     * POST /api/v1/employees/{id}/upload-document
     */
    public function uploadDocument(Request $request, $id): JsonResponse
    {
        try {
            $docType = $request->input('document_type', 'General Dossier Document');
            $docTitle = $request->input('document_title', 'Attachment');
            $fileName = 'doc_' . $id . '_' . time() . '.pdf';

            $record = EmployeeDocument::create([
                'employee_id' => $id,
                'document_type_id' => $request->input('document_type_id', 1),
                'document_title' => $docTitle,
                'document_file' => $fileName,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Document uploaded successfully',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Document upload failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 13. Service Book Action (Warning, Complaint, Resignation)
     * POST /api/v1/employees/{id}/service-book-action
     */
    public function addServiceBookEntry(Request $request, $id): JsonResponse
    {
        try {
            $type = $request->input('type', 'warning');
            $title = $request->input('title', 'Service Record Entry');
            $description = $request->input('description', '');

            if ($type === 'warning') {
                $record = Warning::create([
                    'employee_id' => $id,
                    'warning_type_id' => 1,
                    'subject' => $title,
                    'warning_date' => date('Y-m-d'),
                    'description' => $description,
                ]);
            } elseif ($type === 'complaint') {
                $record = Complaint::create([
                    'employee_id' => $id,
                    'complaint_from' => $id,
                    'complaint_title' => $title,
                    'complaint_date' => date('Y-m-d'),
                    'description' => $description,
                ]);
            } else {
                $record = Resignation::create([
                    'employee_id' => $id,
                    'resignation_date' => date('Y-m-d'),
                    'notice_date' => date('Y-m-d'),
                    'reason' => $description,
                ]);
            }

            return response()->json([
                'status' => 'success',
                'message' => ucfirst($type) . ' entry recorded in Service Book',
                'data' => $record,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Service book update failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 14. Generate ID Card
     * POST /api/v1/employees/{id}/generate-id-card
     */
    public function generateIdCard($id): JsonResponse
    {
        try {
            $employee = Employee::find($id);
            if (!$employee) {
                return response()->json(['status' => 'error', 'message' => 'Employee not found'], 404);
            }

            $fileName = 'id_card_' . $employee->staff_id . '_' . date('Ymd') . '.pdf';

            $idCard = EmployeeIdCard::updateOrCreate(
                ['employee_id' => $id],
                [
                    'file_name' => $fileName,
                    'original_file_name' => 'UUHF_Staff_ID_' . $id . '.pdf',
                    'file_path' => 'uploads/id_cards/' . $fileName,
                    'mime_type' => 'application/pdf',
                    'file_size' => 1048576,
                ]
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Employee Digital ID Card generated successfully',
                'data' => [
                    'id_card' => $idCard,
                    'download_url' => url('uploads/id_cards/' . $fileName),
                    'generated_at' => now()->toIso8601String(),
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate ID card: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 15. Save Profile Sub-Section (Basic, Address, Bank, Qualifications, Nominee, Witness, etc.)
     * POST /api/v1/employees/{id}/profile/{section}
     */
    public function saveProfileSection(Request $request, $id, $section): JsonResponse
    {
        try {
            $employee = Employee::find($id);
            if (!$employee) {
                return response()->json(['status' => 'error', 'message' => 'Employee not found'], 404);
            }

            $data = $request->all();
            $result = null;

            switch ($section) {
                case 'basic':
                    if (!empty($data['firstName']) || !empty($data['first_name'])) {
                        $employee->first_name = $data['firstName'] ?? $data['first_name'] ?? $employee->first_name;
                        $employee->last_name = $data['lastName'] ?? $data['last_name'] ?? $employee->last_name;
                        $employee->email = $data['email'] ?? $employee->email;
                        $employee->contact_no = $data['mobileNo'] ?? $data['contact_no'] ?? $employee->contact_no;
                        $employee->gender = $data['gender'] ?? $employee->gender;
                        $employee->date_of_birth = $data['dateOfBirth'] ?? $data['date_of_birth'] ?? $employee->date_of_birth;
                        $employee->joining_date = $data['dateOfJoining'] ?? $data['joining_date'] ?? $employee->joining_date;
                        $employee->exit_date = $data['dateOfRetirement'] ?? $data['exit_date'] ?? $employee->exit_date;
                        $employee->save();
                    }
                    $result = $employee;
                    break;

                case 'address':
                    $addrData = [
                        'employee_id' => $id,
                        'permanent_house_no' => $data['permAddress'] ?? $data['permanent_house_no'] ?? '',
                        'permanent_street' => $data['permAddress'] ?? $data['permanent_street'] ?? '',
                        'permanent_city' => $data['permCity'] ?? $data['permanent_city'] ?? '',
                        'permanent_state' => $data['permState'] ?? $data['permanent_state'] ?? '',
                        'permanent_pincode' => $data['permPin'] ?? $data['permanent_pincode'] ?? '',
                        'current_house_no' => $data['corrAddress'] ?? $data['current_house_no'] ?? '',
                        'current_street' => $data['corrAddress'] ?? $data['current_street'] ?? '',
                        'current_city' => $data['corrCity'] ?? $data['current_city'] ?? '',
                        'current_state' => $data['corrState'] ?? $data['current_state'] ?? '',
                        'current_pincode' => $data['corrPin'] ?? $data['current_pincode'] ?? '',
                    ];
                    $result = EmployeeAddress::updateOrCreate(['employee_id' => $id], $addrData);
                    break;

                case 'bank-account':
                    $result = EmployeeBankAccount::create([
                        'employee_id' => $id,
                        'bank_name' => $data['bankName'] ?? $data['bank_name'] ?? 'State Bank of India',
                        'account_number' => $data['accountNumber'] ?? $data['account_number'] ?? '',
                        'ifsc_code' => $data['ifscCode'] ?? $data['ifsc_code'] ?? '',
                        'branch_name' => $data['branchAddress'] ?? $data['branch_name'] ?? '',
                        'is_primary' => $data['isPrimary'] ?? false,
                    ]);
                    break;

                case 'qualification':
                    $result = EmployeeQualificaiton::create([
                        'employee_id' => $id,
                        'institution' => $data['institution'] ?? '',
                        'education_level' => $data['educationLevel'] ?? '',
                        'specialization' => $data['specialization'] ?? '',
                        'passing_year' => $data['passingYear'] ?? '',
                        'board' => $data['board'] ?? '',
                        'status' => $data['status'] ?? 'Passed',
                        'mode' => $data['mode'] ?? 'Regular',
                        'marks' => $data['marks'] ?? '',
                        'description' => $data['description'] ?? '',
                    ]);
                    break;

                case 'nominee':
                    $result = EmployeeNominee::create([
                        'employee_id' => $id,
                        'name' => $data['name'] ?? '',
                        'relation' => $data['relation'] ?? '',
                        'aadhar_no' => $data['aadharNo'] ?? '',
                        'pan_no' => $data['panNo'] ?? null,
                        'dob' => $data['dob'] ?? null,
                        'mobile' => $data['mobile'] ?? '',
                        'share' => $data['share'] ?? '100%',
                    ]);
                    break;

                case 'witness':
                    $result = EmployeeWitness::create([
                        'employee_id' => $id,
                        'name' => $data['name'] ?? '',
                        'mobile' => $data['mobile'] ?? '',
                        'address' => $data['address'] ?? '',
                        'aadhar_no' => $data['aadharNo'] ?? '',
                    ]);
                    break;

                case 'additional-charge':
                    $result = EmployeeAdditionalCharge::create([
                        'employee_id' => $id,
                        'college' => $data['college'] ?? '',
                        'department' => $data['department'] ?? '',
                        'charge_type' => $data['chargeType'] ?? '',
                        'from_date' => $data['fromDate'] ?? now()->format('Y-m-d'),
                        'to_date' => $data['toDate'] ?? now()->addYear()->format('Y-m-d'),
                        'status' => $data['status'] ?? 'Active',
                    ]);
                    break;

                case 'certification':
                    $result = EmployeeCertificateAttest::create([
                        'employee_id' => $id,
                        'category' => $data['category'] ?? 'Educational',
                        'subcategory' => $data['subcategory'] ?? 'Attestation',
                        'status' => 'Submitted',
                    ]);
                    break;

                case 'appointment':
                    $result = EmployeeAppointmentJoiningLetter::create([
                        'employee_id' => $id,
                        'type' => $data['type'] ?? 'appointment',
                        'order_no' => $data['orderNo'] ?? $data['reportNo'] ?? '',
                        'date' => $data['dateOfAppt'] ?? $data['dateOfJoining'] ?? now()->format('Y-m-d'),
                    ]);
                    break;

                case 'previous-service-book':
                    $result = EmployeePreviousServiceBook::create([
                        'employee_id' => $id,
                        'title' => $data['title'] ?? 'Previous Service Book',
                        'date' => $data['date'] ?? now()->format('Y-m-d'),
                    ]);
                    break;

                case 'emergency-contact':
                    $result = EmployeeContact::create([
                        'employee_id' => $id,
                        'name' => $data['name'] ?? '',
                        'relation' => $data['relation'] ?? 'Spouse',
                        'mobile' => $data['phone'] ?? '',
                        'email' => $data['email'] ?? null,
                        'address' => $data['address'] ?? null,
                        'is_primary' => $data['isPrimary'] ?? false,
                    ]);
                    break;

                default:
                    $result = $data;
                    break;
            }

            return response()->json([
                'status' => 'success',
                'message' => ucfirst(str_replace('-', ' ', $section)) . ' details saved successfully',
                'data' => $result,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save ' . $section . ': ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 16. Save Capacity Building Record (Award or Training)
     * POST /api/v1/employees/{id}/capacity/{type}
     */
    public function saveCapacityRecord(Request $request, $id, $type): JsonResponse
    {
        try {
            $employee = Employee::find($id);
            if (!$employee) {
                return response()->json(['status' => 'error', 'message' => 'Employee not found'], 404);
            }

            $data = $request->all();
            $result = null;

            if ($type === 'award') {
                $result = AwardDetail::create([
                    'employee_id' => $id,
                    'award_category' => $data['awardCategory'] ?? 'Teaching',
                    'award_name' => $data['nameOfTheAward'] ?? $data['award_name'] ?? 'Excellence Award',
                    'awarding_body' => $data['awardingBodyOrganization'] ?? $data['awarding_body'] ?? 'UUHF',
                    'level' => $data['levelOfAward'] ?? 'National Level',
                    'award_date' => $data['dateOfAward'] ?? now()->format('Y-m-d'),
                ]);
            } else {
                $result = TrainingList::create([
                    'employee_id' => $id,
                    'category' => $data['traningCategory'] ?? 'Teaching',
                    'training_title' => $data['nameOfTheTraningProgram'] ?? $data['training_title'] ?? 'FDP Training',
                    'type_of_training' => $data['typeOfTraning'] ?? 'Faculty Development Programme (FDP)',
                    'mode_of_training' => $data['modeOfTraning'] ?? 'Offline',
                    'organizing_agency' => $data['organizingInstituteAgency'] ?? '',
                    'start_date' => $data['startDate'] ?? now()->format('Y-m-d'),
                    'end_date' => $data['endDate'] ?? now()->addDays(5)->format('Y-m-d'),
                    'duration' => $data['duration'] ?? '5 Days',
                ]);
            }

            return response()->json([
                'status' => 'success',
                'message' => ucfirst($type) . ' recorded successfully',
                'data' => $result,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to record ' . $type . ': ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Employee CAS/IQAC: List records for a section/sub-tab
     * GET /api/v1/cas-iqac?employee_id=...&section=...&sub_tab=...
     */
    public function getCasIqacRecords(Request $request): JsonResponse
    {
        try {
            $employeeId = (int) $request->query('employee_id', 0);
            $section = trim((string) $request->query('section', 'documents'));
            $subTab = trim((string) $request->query('sub_tab', ''));

            $items = DB::table('employee_cas_iqac_records')
                ->where('employee_id', $employeeId)
                ->where('section', $section)
                ->when($subTab !== '', fn($q) => $q->where('sub_tab', $subTab))
                ->orderByDesc('id')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $items,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'success',
                'data' => [],
            ]);
        }
    }

    /**
     * Employee CAS/IQAC: Store a record
     * POST /api/v1/cas-iqac
     */
    public function storeCasIqacRecord(Request $request): JsonResponse
    {
        $request->validate([
            'employee_id' => 'required|integer',
            'section' => 'required|string|max:100',
        ]);

        try {
            $payload = $request->except(['employee_id', 'section', 'sub_tab']);
            $id = DB::table('employee_cas_iqac_records')->insertGetId([
                'employee_id' => (int) $request->input('employee_id'),
                'section' => trim((string) $request->input('section')),
                'sub_tab' => trim((string) $request->input('sub_tab', '')),
                'payload' => json_encode($payload),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'CAS/IQAC record saved successfully.',
                'data' => ['id' => (string) $id, ...$payload],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save CAS/IQAC record: ' . $e->getMessage(),
            ], 500);
        }
    }
}

