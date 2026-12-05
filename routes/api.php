<?php

use App\Http\Controllers\Api\DashboardApiController;
use App\Http\Controllers\Api\EmployeeApiController;
use App\Http\Controllers\Api\CollegeAdminApiController;
use App\Http\Controllers\Api\EmployeeDossierApiController;
use App\Http\Controllers\Api\AnnouncementApiController;
use App\Http\Controllers\Api\LeaveApiController;
use App\Http\Controllers\Api\AddonApiController;
use App\Http\Controllers\Api\NocApiController;
use App\Http\Controllers\Api\CustomizeSettingApiController;
use App\Http\Controllers\Api\OrganizationApiController;
use App\Http\Controllers\Api\TrainingAwardApiController;
use App\Http\Controllers\Api\AuthorityApiController;
use App\Http\Controllers\Api\EstablishmentModuleApiController;
use App\Http\Controllers\Api\OperationsModuleApiController;
use App\Http\Controllers\Api\PayrollModuleApiController;
use App\Http\Controllers\Api\AuthApiController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Mobile REST API Routes (VCSG UUHF HRMS Mobile Application)
|--------------------------------------------------------------------------
|
| Dedicated, isolated API routes for the React Native mobile application.
| Existing web controllers and monolith logic are completely untouched.
|
*/

Route::prefix('v1')->group(function () {
    Route::get('health', function () {
        try {
            \Illuminate\Support\Facades\DB::select('SELECT 1');
            return response()->json([
                'status' => 'ok',
                'db' => 'connected',
                'php' => PHP_VERSION,
                'laravel' => app()->version(),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    });
    // 0. Authentication Endpoints (Admin & Employee Mobile Login + OTP)
    Route::prefix('auth')->group(function () {
        Route::post('login', [AuthApiController::class, 'login']);
        Route::post('verify-otp', [AuthApiController::class, 'verifyOtp']);
        Route::post('resend-otp', [AuthApiController::class, 'resendOtp']);
        Route::get('me', [AuthApiController::class, 'me']);
        Route::post('logout', [AuthApiController::class, 'logout']);
    });

    // 1. Dashboard Consolidated & Granular Endpoints
    Route::prefix('dashboard')->group(function () {
        Route::get('/', [DashboardApiController::class, 'getDashboardSummary']);
        Route::get('metrics', [DashboardApiController::class, 'getMetrics']);
        Route::get('announcements', [DashboardApiController::class, 'getAnnouncements']);
        Route::get('submissions', [DashboardApiController::class, 'getSubmissions']);
        Route::get('celebrations', [DashboardApiController::class, 'getCelebrations']);
        Route::get('retirements', [DashboardApiController::class, 'getRetirements']);
        Route::get('analytics', [DashboardApiController::class, 'getAnalytics']);
    });

    // 1b. Employee Panel Dashboard
    Route::get('employee/dashboard', [DashboardApiController::class, 'getEmployeeDashboard']);

    // 1c. Employee CAS/IQAC Records
    Route::get('cas-iqac', [EmployeeDossierApiController::class, 'getCasIqacRecords']);
    Route::post('cas-iqac', [EmployeeDossierApiController::class, 'storeCasIqacRecord']);

    // 2. Employees, Approvals & Directory Endpoints
    Route::prefix('employees')->group(function () {
        // Page 1: Employees List & Add User
        Route::get('/', [EmployeeApiController::class, 'index']);
        Route::post('/', [EmployeeApiController::class, 'store']);
        
        // Page 3: University Directory & Emergency/Social Contacts
        Route::get('directory', [EmployeeApiController::class, 'getDirectory']);
        Route::get('{id}/emergency-contacts', [EmployeeApiController::class, 'getEmergencyContact']);
        Route::get('{id}/social-profile', [EmployeeApiController::class, 'getSocialProfile']);

        // Page 2: Request Profile Approvals
        Route::get('profile-approvals/qualifications', [EmployeeApiController::class, 'getQualificationsApprovals']);
        Route::post('profile-approvals/qualifications/{id}/action', [EmployeeApiController::class, 'actionQualificationApproval']);
        Route::get('profile-approvals/previous-service', [EmployeeApiController::class, 'getPreviousServiceApprovals']);
        Route::post('profile-approvals/previous-service/{id}/action', [EmployeeApiController::class, 'actionPreviousServiceApproval']);

        // Single Employee Dossier
        Route::get('{id}', [EmployeeApiController::class, 'show']);

        // Update User on Employees List (Edit Modal)
        Route::put('users/{id}', [EmployeeApiController::class, 'updateUser']);

        // Addon Employee Directory & Relieving Letter Upload
        Route::get('addon-directory', [EmployeeApiController::class, 'getAddonEmployees']);
        Route::post('addon-directory', [EmployeeApiController::class, 'storeAddonEmployee']);
        Route::post('{id}/upload-relieving-letter', [EmployeeApiController::class, 'uploadRelievingLetter']);

        // Complete Employee Dossier (10 Tabs & 23 Sub-Modules)
        Route::get('{id}/dossier', [EmployeeDossierApiController::class, 'getDossier']);
        Route::post('{id}/salary-basic', [EmployeeDossierApiController::class, 'addBasicSalary']);
        Route::post('{id}/salary-allowance', [EmployeeDossierApiController::class, 'addSalaryAllowance']);
        Route::post('{id}/salary-deduction', [EmployeeDossierApiController::class, 'addSalaryDeduction']);
        Route::post('{id}/special-allowance', [EmployeeDossierApiController::class, 'addSpecialAllowance']);
        Route::post('{id}/special-deduction', [EmployeeDossierApiController::class, 'addSpecialDeduction']);
        Route::post('{id}/recovery', [EmployeeDossierApiController::class, 'addRecovery']);
        Route::post('{id}/source-salary', [EmployeeDossierApiController::class, 'addSourceSalary']);
        Route::post('{id}/college-donation', [EmployeeDossierApiController::class, 'addCollegeDonation']);
        Route::post('{id}/upload-photo', [EmployeeDossierApiController::class, 'uploadPhoto']);
        Route::post('{id}/upload-hand-impression', [EmployeeDossierApiController::class, 'uploadHandImpression']);
        Route::post('{id}/upload-document', [EmployeeDossierApiController::class, 'uploadDocument']);
        Route::post('{id}/service-book-action', [EmployeeDossierApiController::class, 'addServiceBookEntry']);
        Route::post('{id}/generate-id-card', [EmployeeDossierApiController::class, 'generateIdCard']);
        Route::post('{id}/profile/{section}', [EmployeeDossierApiController::class, 'saveProfileSection']);
        Route::post('{id}/capacity/{type}', [EmployeeDossierApiController::class, 'saveCapacityRecord']);
    });

    // 3. College Admin Endpoints (Mirrors hrms.vcsguuhf.ac.in/college_admin)
    // 3. College Admin Endpoints
    Route::prefix('college-admins')->group(function () {
        Route::get('/', [CollegeAdminApiController::class, 'index']);
        Route::get('colleges', [CollegeAdminApiController::class, 'colleges']);
        Route::post('/', [CollegeAdminApiController::class, 'store']);
        Route::get('{id}', [CollegeAdminApiController::class, 'show']);
        Route::put('{id}', [CollegeAdminApiController::class, 'update']);
        Route::delete('{id}', [CollegeAdminApiController::class, 'destroy']);
    });

    // 4. University Circulars & Announcements
    Route::prefix('announcements')->group(function () {
        Route::get('/', [AnnouncementApiController::class, 'index']);
        Route::post('/', [AnnouncementApiController::class, 'store']);
        Route::get('{id}', [AnnouncementApiController::class, 'show']);
        Route::delete('{id}', [AnnouncementApiController::class, 'destroy']);
    });

    // 5. Leave Management & Balances
    Route::prefix('leaves')->group(function () {
        Route::get('/', [LeaveApiController::class, 'index']);
        Route::post('/', [LeaveApiController::class, 'store']);
        Route::get('balance/{employeeId}', [LeaveApiController::class, 'getBalance']);
    });

    // 6. Addon Management (Retired Employees & Bulk Import)
    Route::prefix('addon')->group(function () {
        Route::get('retired-employees', [AddonApiController::class, 'getRetiredEmployees']);
        Route::post('import', [AddonApiController::class, 'importEmployees']);
        Route::get('import/template', [AddonApiController::class, 'getImportTemplate']);
    });

    // 7. Admin & Employee NOC Management (Applications, Workflow & Issuance)
    Route::prefix('noc')->group(function () {
        Route::get('applications', [NocApiController::class, 'index']);
        Route::get('applications/{id}', [NocApiController::class, 'show']);
        Route::post('applications/{id}/issue', [NocApiController::class, 'issue']);
        Route::get('my-applications', [NocApiController::class, 'myApplications']);
        Route::post('apply', [NocApiController::class, 'apply']);
    });

    // 8. Customize Settings (General, Mail, Qualifications & Variables)
    Route::prefix('settings')->group(function () {
        Route::get('general', [CustomizeSettingApiController::class, 'getGeneralSettings']);
        Route::post('general', [CustomizeSettingApiController::class, 'updateGeneralSettings']);
        Route::get('mail', [CustomizeSettingApiController::class, 'getMailSettings']);
        Route::post('mail', [CustomizeSettingApiController::class, 'updateMailSettings']);
        Route::get('qualifications', [CustomizeSettingApiController::class, 'getQualifications']);
        Route::post('qualifications/education-level', [CustomizeSettingApiController::class, 'storeEducationLevel']);
        Route::get('variables', [CustomizeSettingApiController::class, 'getVariables']);
        Route::post('variables/leave-type', [CustomizeSettingApiController::class, 'storeLeaveType']);
    });

    // 9. Organization Management (Additional Charge Types, Allowances, Announcements)
    Route::prefix('organization')->group(function () {
        Route::get('additional-charge-types', [OrganizationApiController::class, 'getAdditionalChargeTypes']);
        Route::post('additional-charge-types', [OrganizationApiController::class, 'storeAdditionalChargeType']);
        Route::delete('additional-charge-types/{id}', [OrganizationApiController::class, 'destroyAdditionalChargeType']);
        Route::get('allowances', [OrganizationApiController::class, 'getAllowances']);
        Route::post('allowances', [OrganizationApiController::class, 'storeAllowance']);
        Route::delete('allowances/{id}', [OrganizationApiController::class, 'destroyAllowance']);
        Route::get('announcements', [OrganizationApiController::class, 'getAnnouncements']);
        Route::post('announcements', [OrganizationApiController::class, 'storeAnnouncement']);
        Route::delete('announcements/{id}', [OrganizationApiController::class, 'destroyAnnouncement']);
        Route::get('announcement-types', [OrganizationApiController::class, 'getAnnouncementTypes']);
        Route::post('announcement-types', [OrganizationApiController::class, 'storeAnnouncementType']);
        Route::delete('announcement-types/{id}', [OrganizationApiController::class, 'destroyAnnouncementType']);
        Route::get('college-donations', [OrganizationApiController::class, 'getCollegeDonations']);
        Route::post('college-donations', [OrganizationApiController::class, 'storeCollegeDonation']);
        Route::delete('college-donations/{id}', [OrganizationApiController::class, 'destroyCollegeDonation']);
        Route::get('categories', [OrganizationApiController::class, 'getCategories']);
        Route::post('categories', [OrganizationApiController::class, 'storeCategory']);
        Route::delete('categories/{id}', [OrganizationApiController::class, 'destroyCategory']);
        Route::get('deductions', [OrganizationApiController::class, 'getDeductions']);
        Route::post('deductions', [OrganizationApiController::class, 'storeDeduction']);
        Route::delete('deductions/{id}', [OrganizationApiController::class, 'destroyDeduction']);
        Route::get('designations', [OrganizationApiController::class, 'getDesignations']);
        Route::post('designations', [OrganizationApiController::class, 'storeDesignation']);
        Route::delete('designations/{id}', [OrganizationApiController::class, 'destroyDesignation']);
        Route::get('specializations', [OrganizationApiController::class, 'getSpecializations']);
        Route::post('specializations', [OrganizationApiController::class, 'storeSpecialization']);
        Route::delete('specializations/{id}', [OrganizationApiController::class, 'destroySpecialization']);
        Route::get('da', [OrganizationApiController::class, 'getDAs']);
        Route::post('da', [OrganizationApiController::class, 'storeDA']);
        Route::delete('da/{id}', [OrganizationApiController::class, 'destroyDA']);
        Route::get('employee-categories', [OrganizationApiController::class, 'getEmployeeCategories']);
        Route::post('employee-categories', [OrganizationApiController::class, 'storeEmployeeCategory']);
        Route::delete('employee-categories/{id}', [OrganizationApiController::class, 'destroyEmployeeCategory']);
        Route::get('family-relations', [OrganizationApiController::class, 'getFamilyRelations']);
        Route::post('family-relations', [OrganizationApiController::class, 'storeFamilyRelation']);
        Route::delete('family-relations/{id}', [OrganizationApiController::class, 'destroyFamilyRelation']);
        Route::get('gpf-interest-rates', [OrganizationApiController::class, 'getGpfInterestRates']);
        Route::post('gpf-interest-rates', [OrganizationApiController::class, 'storeGpfInterestRate']);
        Route::delete('gpf-interest-rates/{id}', [OrganizationApiController::class, 'destroyGpfInterestRate']);
        Route::get('grade-pays', [OrganizationApiController::class, 'getGradePays']);
        Route::post('grade-pays', [OrganizationApiController::class, 'storeGradePay']);
        Route::delete('grade-pays/{id}', [OrganizationApiController::class, 'destroyGradePay']);
        Route::get('grievance-categories', [OrganizationApiController::class, 'getGrievanceCategories']);
        Route::post('grievance-categories', [OrganizationApiController::class, 'storeGrievanceCategory']);
        Route::delete('grievance-categories/{id}', [OrganizationApiController::class, 'destroyGrievanceCategory']);
        Route::get('grievance-names', [OrganizationApiController::class, 'getGrievanceNames']);
        Route::post('grievance-names', [OrganizationApiController::class, 'storeGrievanceName']);
        Route::delete('grievance-names/{id}', [OrganizationApiController::class, 'destroyGrievanceName']);

        Route::get('grievance-committee-members', [OrganizationApiController::class, 'getGrievanceCommitteeMembers']);
        Route::post('grievance-committee-members', [OrganizationApiController::class, 'storeGrievanceCommitteeMember']);
        Route::delete('grievance-committee-members/{id}', [OrganizationApiController::class, 'destroyGrievanceCommitteeMember']);

        Route::get('colleges', [OrganizationApiController::class, 'getColleges']);
        Route::post('colleges', [OrganizationApiController::class, 'storeCollege']);
        Route::delete('colleges/{id}', [OrganizationApiController::class, 'destroyCollege']);

        Route::get('locations', [OrganizationApiController::class, 'getLocations']);
        Route::post('locations', [OrganizationApiController::class, 'storeLocation']);
        Route::delete('locations/{id}', [OrganizationApiController::class, 'destroyLocation']);

        Route::get('leave-policies', [OrganizationApiController::class, 'getLeavePolicies']);
        Route::post('leave-policies', [OrganizationApiController::class, 'storeLeavePolicy']);
        Route::delete('leave-policies/{id}', [OrganizationApiController::class, 'destroyLeavePolicy']);

        Route::get('holidays', [OrganizationApiController::class, 'getHolidays']);
        Route::post('holidays', [OrganizationApiController::class, 'storeHoliday']);
        Route::post('holidays/copy-to-next-year', [OrganizationApiController::class, 'copyHolidaysToNextYear']);
        Route::delete('holidays/{id}', [OrganizationApiController::class, 'destroyHoliday']);

        Route::get('office-shifts', [OrganizationApiController::class, 'getOfficeShifts']);
        Route::post('office-shifts', [OrganizationApiController::class, 'storeOfficeShift']);


        Route::get('pay-commissions', [OrganizationApiController::class, 'getPayCommissions']);
        Route::post('pay-commissions', [OrganizationApiController::class, 'storePayCommission']);

        Route::get('recoveries', [OrganizationApiController::class, 'getRecoveries']);
        Route::post('recoveries', [OrganizationApiController::class, 'storeRecovery']);

        Route::get('special-allowances', [OrganizationApiController::class, 'getSpecialAllowances']);
        Route::post('special-allowances', [OrganizationApiController::class, 'storeSpecialAllowance']);

        Route::get('special-deductions', [OrganizationApiController::class, 'getSpecialDeductions']);
        Route::post('special-deductions', [OrganizationApiController::class, 'storeSpecialDeduction']);

        Route::get('sub-categories', [OrganizationApiController::class, 'getSubCategories']);
        Route::post('sub-categories', [OrganizationApiController::class, 'storeSubCategory']);

        Route::get('sar-administrative-responsibilities', [OrganizationApiController::class, 'getSarAdministrativeResponsibilities']);
        Route::post('sar-administrative-responsibilities', [OrganizationApiController::class, 'storeSarAdministrativeResponsibility']);

        Route::get('sar-exam-duties', [OrganizationApiController::class, 'getSarExamDuties']);
        Route::post('sar-exam-duties', [OrganizationApiController::class, 'storeSarExamDuty']);

        Route::get('tax-rebate-donations', [OrganizationApiController::class, 'getTaxRebateDonations']);
        Route::post('tax-rebate-donations', [OrganizationApiController::class, 'storeTaxRebateDonation']);

        Route::get('titles', [OrganizationApiController::class, 'getTitles']);
        Route::post('titles', [OrganizationApiController::class, 'storeTitle']);

        Route::get('financial-years', [OrganizationApiController::class, 'getFinancialYears']);
        Route::post('financial-years', [OrganizationApiController::class, 'storeFinancialYear']);

        Route::get('form-16', [OrganizationApiController::class, 'getForm16']);
        Route::post('form-16', [OrganizationApiController::class, 'storeForm16']);

        Route::get('form-16-standard-deductions', [OrganizationApiController::class, 'getForm16StandardDeductions']);
        Route::post('form-16-standard-deductions', [OrganizationApiController::class, 'storeForm16StandardDeduction']);

        Route::get('form-16-limits', [OrganizationApiController::class, 'getForm16Limits']);
        Route::post('form-16-limits', [OrganizationApiController::class, 'storeForm16Limit']);

        Route::get('form-16-new-tax-regime-slabs', [OrganizationApiController::class, 'getForm16NewTaxRegimeSlabs']);
        Route::post('form-16-new-tax-regime-slabs', [OrganizationApiController::class, 'storeForm16NewTaxRegimeSlab']);

        Route::get('form-16-old-tax-regime-slabs', [OrganizationApiController::class, 'getForm16OldTaxRegimeSlabs']);
        Route::post('form-16-old-tax-regime-slabs', [OrganizationApiController::class, 'storeForm16OldTaxRegimeSlab']);

        Route::get('hobbies', [OrganizationApiController::class, 'getHobbies']);
        Route::post('hobbies', [OrganizationApiController::class, 'storeHobby']);
        Route::delete('hobbies/{id}', [OrganizationApiController::class, 'destroyHobby']);
        Route::get('form16-life-insurance', [OrganizationApiController::class, 'getForm16LifeInsurances']);
        Route::post('form16-life-insurance', [OrganizationApiController::class, 'storeForm16LifeInsurance']);
        Route::delete('form16-life-insurance/{id}', [OrganizationApiController::class, 'destroyForm16LifeInsurance']);

        // Generic update and delete endpoint for Organization masters
        Route::put('{resource}/{id}', [EstablishmentModuleApiController::class, 'updateOrganizationRecord']);
        Route::delete('{resource}/{id}', [EstablishmentModuleApiController::class, 'deleteOrganizationRecord']);
    });

    // 10. Training Master
    Route::prefix('training')->group(function () {
        Route::get('programs', [TrainingAwardApiController::class, 'getPrograms']);
        Route::post('programs', [TrainingAwardApiController::class, 'storeProgram']);
        Route::delete('programs/{id}', [TrainingAwardApiController::class, 'destroyProgram']);
        Route::get('details', [TrainingAwardApiController::class, 'getTrainingDetails']);
        Route::post('details', [TrainingAwardApiController::class, 'storeTrainingDetail']);
        Route::post('details/{id}/action', [TrainingAwardApiController::class, 'actionTrainingDetail']);
        Route::delete('details/{id}', [TrainingAwardApiController::class, 'destroyTrainingDetail']);
        Route::get('lookups', [TrainingAwardApiController::class, 'getTrainingLookups']);
        Route::post('lookups/{category}', [TrainingAwardApiController::class, 'storeTrainingLookup']);
        Route::put('lookups/{category}/{id}', [TrainingAwardApiController::class, 'updateTrainingLookup']);
    });

    // 11. Award Master
    Route::prefix('awards')->group(function () {
        Route::get('/', [TrainingAwardApiController::class, 'getAwards']);
        Route::post('/', [TrainingAwardApiController::class, 'storeAward']);
        Route::post('{id}/action', [TrainingAwardApiController::class, 'actionAward']);
        Route::delete('{id}', [TrainingAwardApiController::class, 'destroyAward']);
        Route::get('lookups', [TrainingAwardApiController::class, 'getAwardLookups']);
        Route::post('lookups/{category}', [TrainingAwardApiController::class, 'storeAwardLookup']);
        Route::put('lookups/{category}/{id}', [TrainingAwardApiController::class, 'updateAwardLookup']);
    });

    // 12. Establishment Modules (Authority, Attestation, Appraisal, Character, Service Records, Seniority, Logistic, Notice Circular)
    Route::get('notices', [EstablishmentModuleApiController::class, 'getNotices']);
    Route::post('notices', [EstablishmentModuleApiController::class, 'storeNotice']);
    Route::delete('notices/{id}', [EstablishmentModuleApiController::class, 'destroyNotice']);
    Route::post('notices/{id}/delete', [EstablishmentModuleApiController::class, 'destroyNotice']);

    // Indent Book
    Route::get('indent-books', [EstablishmentModuleApiController::class, 'getIndentBooks']);
    Route::post('indent-books', [EstablishmentModuleApiController::class, 'storeIndentBook']);

    // Employee Grievance (Accused & Victim)
    Route::get('grievance/accused', [EstablishmentModuleApiController::class, 'getGrievanceAccused']);
    Route::post('grievance/accused', [EstablishmentModuleApiController::class, 'storeGrievanceAccused']);
    Route::post('grievance/accused/{id}/delete', [EstablishmentModuleApiController::class, 'destroyGrievanceAccused']);
    Route::get('grievance/victim', [EstablishmentModuleApiController::class, 'getGrievanceVictim']);
    Route::post('grievance/victim', [EstablishmentModuleApiController::class, 'storeGrievanceVictim']);
    Route::post('grievance/victim/{id}/delete', [EstablishmentModuleApiController::class, 'destroyGrievanceVictim']);
    Route::prefix('authority')->group(function () {
        Route::get('meta', [AuthorityApiController::class, 'getAuthorityMeta']);
        Route::get('award-authority', [AuthorityApiController::class, 'getAwardAuthority']);
        Route::post('award-authority', [AuthorityApiController::class, 'saveAwardAuthority']);
        Route::delete('award-authority/{designationId}', [AuthorityApiController::class, 'revokeAwardAuthority']);

        Route::get('signatory-id-card', [AuthorityApiController::class, 'getSignatoryIdCard']);
        Route::post('signatory-id-card', [AuthorityApiController::class, 'saveSignatoryIdCard']);

        Route::get('college-head', [AuthorityApiController::class, 'getCollegeHeads']);
        Route::post('college-head', [AuthorityApiController::class, 'saveCollegeHead']);
        Route::put('college-head/{id}', [AuthorityApiController::class, 'updateCollegeHead']);

        Route::get('cas-iqac', [AuthorityApiController::class, 'getCasIqacAuthority']);
        Route::post('cas-iqac', [AuthorityApiController::class, 'saveCasIqacAuthority']);

        Route::get('department-head', [AuthorityApiController::class, 'getDepartmentHeads']);
        Route::post('department-head', [AuthorityApiController::class, 'saveDepartmentHead']);
        Route::put('department-head/{id}', [AuthorityApiController::class, 'updateDepartmentHead']);

        Route::get('gpf-withdraw', [AuthorityApiController::class, 'getGpfWithdrawAuthority']);
        Route::post('gpf-withdraw', [AuthorityApiController::class, 'saveGpfWithdrawAuthority']);
        Route::put('gpf-withdraw/{id}', [AuthorityApiController::class, 'updateGpfWithdrawAuthority']);

        Route::get('increment-offer', [AuthorityApiController::class, 'getIncrementOfferAuthority']);
        Route::post('increment-offer', [AuthorityApiController::class, 'saveIncrementOfferAuthority']);
        Route::put('increment-offer/{id}', [AuthorityApiController::class, 'updateIncrementOfferAuthority']);

        Route::get('logistic-complaint', [AuthorityApiController::class, 'getLogisticComplaintAuthority']);
        Route::post('logistic-complaint', [AuthorityApiController::class, 'saveLogisticComplaintAuthority']);
        Route::put('logistic-complaint/{id}', [AuthorityApiController::class, 'updateLogisticComplaintAuthority']);

        Route::get('leave-approval/overview', [AuthorityApiController::class, 'getLeaveApprovalAuthorityOverview']);
        Route::get('leave-approval/{tier}', [AuthorityApiController::class, 'getLeaveTierAuthority']);
        Route::post('leave-approval/{tier}', [AuthorityApiController::class, 'saveLeaveTierAuthority']);
        Route::put('leave-approval/{tier}/{id}', [AuthorityApiController::class, 'updateLeaveTierAuthority']);

        Route::get('resignation', [AuthorityApiController::class, 'getResignationApprovalAuthority']);
        Route::post('resignation', [AuthorityApiController::class, 'saveResignationApprovalAuthority']);
        Route::put('resignation/{id}', [AuthorityApiController::class, 'updateResignationApprovalAuthority']);

        Route::get('training', [AuthorityApiController::class, 'getTraningAuthority']);
        Route::post('training', [AuthorityApiController::class, 'saveTraningAuthority']);

        Route::get('transport-head', [AuthorityApiController::class, 'getTransportHeadAuthority']);
        Route::post('transport-head', [AuthorityApiController::class, 'saveTransportHeadAuthority']);

        Route::get('vehicle-indent', [AuthorityApiController::class, 'getVehicleIndentAuthority']);
        Route::post('vehicle-indent', [AuthorityApiController::class, 'saveVehicleIndentAuthority']);

        // 14. Attestation Form Authority
        Route::get('attestation-form/overview', [AuthorityApiController::class, 'getAttestationFormOverview']);
        Route::get('attestation-form/schedules', [AuthorityApiController::class, 'getAttestationSchedules']);
        Route::post('attestation-form/schedules', [AuthorityApiController::class, 'saveAttestationSchedule']);
        Route::put('attestation-form/schedules/{id}', [AuthorityApiController::class, 'updateAttestationSchedule']);
        Route::delete('attestation-form/schedules/{id}', [AuthorityApiController::class, 'deleteAttestationSchedule']);
        Route::get('attestation-form/approval-authority', [AuthorityApiController::class, 'getAttestationApprovalAuthority']);
        Route::post('attestation-form/approval-authority', [AuthorityApiController::class, 'saveAttestationApprovalAuthority']);

        // 15. Performance Assessment Report Approval Authority
        Route::get('performance-assessment/overview', [AuthorityApiController::class, 'getPerformanceAssessmentOverview']);
        Route::get('performance-assessment/schedules', [AuthorityApiController::class, 'getPerformanceAssessmentSchedules']);
        Route::post('performance-assessment/schedules', [AuthorityApiController::class, 'savePerformanceAssessmentSchedule']);
        Route::put('performance-assessment/schedules/{id}', [AuthorityApiController::class, 'updatePerformanceAssessmentSchedule']);
        Route::delete('performance-assessment/schedules/{id}', [AuthorityApiController::class, 'deletePerformanceAssessmentSchedule']);
        Route::get('performance-assessment/authority', [AuthorityApiController::class, 'getPerformanceAssessmentAuthority']);
        Route::post('performance-assessment/authority', [AuthorityApiController::class, 'savePerformanceAssessmentAuthority']);

        // 16. Annual Character Report Approval Authority
        Route::get('annual-character-report/overview', [AuthorityApiController::class, 'getAnnualCharacterReportOverview']);
        Route::get('annual-character-report/schedules', [AuthorityApiController::class, 'getAnnualCharacterReportSchedules']);
        Route::post('annual-character-report/schedules', [AuthorityApiController::class, 'saveAnnualCharacterReportSchedule']);
        Route::put('annual-character-report/schedules/{id}', [AuthorityApiController::class, 'updateAnnualCharacterReportSchedule']);
        Route::delete('annual-character-report/schedules/{id}', [AuthorityApiController::class, 'deleteAnnualCharacterReportSchedule']);
        Route::get('annual-character-report/authority', [AuthorityApiController::class, 'getAnnualCharacterReportAuthority']);
        Route::post('annual-character-report/authority', [AuthorityApiController::class, 'saveAnnualCharacterReportAuthority']);
    });

    Route::get('authorities', [EstablishmentModuleApiController::class, 'getAuthorities']);
    Route::post('authorities', [EstablishmentModuleApiController::class, 'storeAuthority']);
    Route::delete('authorities/{id}', [EstablishmentModuleApiController::class, 'destroyAuthority']);

    Route::get('attestations', [EstablishmentModuleApiController::class, 'getAttestations']);
    Route::post('attestations/{id}/action', [EstablishmentModuleApiController::class, 'actionAttestation']);

    Route::get('appraisals', [EstablishmentModuleApiController::class, 'getAppraisals']);
    Route::post('appraisals/{id}/review', [EstablishmentModuleApiController::class, 'reviewAppraisal']);

    Route::get('character-certificates', [EstablishmentModuleApiController::class, 'getCharacterCertificates']);
    Route::post('character-certificates/{id}/review', [EstablishmentModuleApiController::class, 'reviewCharacterCertificate']);

    Route::get('service-records', [EstablishmentModuleApiController::class, 'getServiceRecords']);
    Route::post('service-records', [EstablishmentModuleApiController::class, 'storeServiceRecord']);

    // Service Records / Core HR (Resignations, Terminations & Warnings)
    Route::get('core-hr/resignations', [EstablishmentModuleApiController::class, 'getResignations']);
    Route::post('core-hr/resignations', [EstablishmentModuleApiController::class, 'storeResignation']);
    Route::delete('core-hr/resignations/{id}', [EstablishmentModuleApiController::class, 'destroyResignation']);
    Route::post('core-hr/resignations/{id}/delete', [EstablishmentModuleApiController::class, 'destroyResignation']);

    Route::get('core-hr/terminations', [EstablishmentModuleApiController::class, 'getTerminations']);
    Route::post('core-hr/terminations', [EstablishmentModuleApiController::class, 'storeTermination']);
    Route::delete('core-hr/terminations/{id}', [EstablishmentModuleApiController::class, 'destroyTermination']);
    Route::post('core-hr/terminations/{id}/delete', [EstablishmentModuleApiController::class, 'destroyTermination']);

    Route::get('core-hr/warnings', [EstablishmentModuleApiController::class, 'getWarnings']);
    Route::post('core-hr/warnings', [EstablishmentModuleApiController::class, 'storeWarning']);
    Route::delete('core-hr/warnings/{id}', [EstablishmentModuleApiController::class, 'destroyWarning']);
    Route::post('core-hr/warnings/{id}/delete', [EstablishmentModuleApiController::class, 'destroyWarning']);

    Route::get('service-records/terminations', [EstablishmentModuleApiController::class, 'getTerminations']);
    Route::post('service-records/terminations', [EstablishmentModuleApiController::class, 'storeTermination']);
    Route::delete('service-records/terminations/{id}', [EstablishmentModuleApiController::class, 'destroyTermination']);

    Route::get('service-records/warnings', [EstablishmentModuleApiController::class, 'getWarnings']);
    Route::post('service-records/warnings', [EstablishmentModuleApiController::class, 'storeWarning']);
    Route::delete('service-records/warnings/{id}', [EstablishmentModuleApiController::class, 'destroyWarning']);

    Route::get('seniority', [EstablishmentModuleApiController::class, 'getSeniority']);

    Route::get('logistic-demands', [EstablishmentModuleApiController::class, 'getLogisticDemands']);
    Route::post('logistic-demands', [EstablishmentModuleApiController::class, 'storeLogisticDemand']);
    Route::post('logistic-demands/{id}/action', [EstablishmentModuleApiController::class, 'actionLogisticDemand']);

    // 13. Operations Modules (Attendance, Leave Approvals, Security, Audits)
    Route::prefix('attendance')->group(function () {
        Route::get('/', [OperationsModuleApiController::class, 'getAttendanceOverview']);
        Route::post('regularize/{id}', [OperationsModuleApiController::class, 'regularizeAttendance']);
        Route::post('shifts', [OperationsModuleApiController::class, 'storeShift']);
        Route::get('update-attendances', [OperationsModuleApiController::class, 'getUpdateAttendances']);
        Route::post('update-attendances', [OperationsModuleApiController::class, 'storeUpdateAttendance']);
        Route::put('update-attendances/{id}', [OperationsModuleApiController::class, 'updateUpdateAttendance']);
        Route::delete('update-attendances/{id}', [OperationsModuleApiController::class, 'deleteUpdateAttendance']);
        Route::get('close-records', [OperationsModuleApiController::class, 'getAttendanceCloseRecords']);
        Route::post('close-records/mark-checked', [OperationsModuleApiController::class, 'markAttendanceCloseChecked']);
        Route::post('import-manual', [OperationsModuleApiController::class, 'importManualAttendance']);
    });

    Route::get('leave-approvals', [OperationsModuleApiController::class, 'getLeaveApprovals']);
    Route::post('leave-approvals/{id}/action', [OperationsModuleApiController::class, 'actionLeaveApproval']);

    Route::prefix('security')->group(function () {
        Route::get('/', [OperationsModuleApiController::class, 'getSecurityOverview']);
        Route::post('ips', [OperationsModuleApiController::class, 'storeIpSetting']);
        Route::delete('ips/{id}', [OperationsModuleApiController::class, 'destroyIpSetting']);
        Route::post('roles/{id}/toggle', [OperationsModuleApiController::class, 'toggleRole']);
    });

    Route::get('records-audits', [OperationsModuleApiController::class, 'getRecordsAudits']);

    // 14. Payroll & Enterprise Reports
    Route::prefix('payroll')->group(function () {
        Route::get('/', [PayrollModuleApiController::class, 'getPayrollOverview']);
        Route::post('process', [PayrollModuleApiController::class, 'closeMonthPayroll']);
        Route::post('generate-salary', [PayrollModuleApiController::class, 'generateSalary']);
        Route::post('close-generated-salary', [PayrollModuleApiController::class, 'closeGeneratedSalary']);
        Route::post('submit-closed-salary', [PayrollModuleApiController::class, 'submitClosedSalary']);
        Route::get('payment-history', [PayrollModuleApiController::class, 'getPaymentHistory']);
    });

        // 14. Establishment Reports (18 Official Sub-Pages)
    Route::prefix('establishment-report')->group(function () {
        Route::get('award', [EstablishmentModuleApiController::class, 'getAwardReport']);
        Route::get('acp-macp', [EstablishmentModuleApiController::class, 'getAcpMacpReport']);
        Route::get('category', [EstablishmentModuleApiController::class, 'getCategoryWiseReport']);
        Route::get('employee-wise', [EstablishmentModuleApiController::class, 'getEmployeeWiseReport']);
        Route::get('employee-details', [EstablishmentModuleApiController::class, 'getEmployeeDetailsReport']);
        Route::get('employee-hod', [EstablishmentModuleApiController::class, 'getEmployeeHodReport']);
        Route::get('bank-details', [EstablishmentModuleApiController::class, 'getBankDetailsReport']);
        Route::get('nominee-details', [EstablishmentModuleApiController::class, 'getNomineeDetailsReport']);
        Route::get('celebration', [EstablishmentModuleApiController::class, 'getCelebrationReport']);
        Route::get('document', [EstablishmentModuleApiController::class, 'getDocumentReport']);
        Route::get('qualification', [EstablishmentModuleApiController::class, 'getQualificationReport']);
        Route::get('gender-wise', [EstablishmentModuleApiController::class, 'getGenderWiseReport']);
        Route::get('resignation', [EstablishmentModuleApiController::class, 'getResignationReport']);
        Route::get('employees', [EstablishmentModuleApiController::class, 'getServiceBookReport']);
        Route::get('sub-category', [EstablishmentModuleApiController::class, 'getSubCategoryWiseReport']);
        Route::get('training', [EstablishmentModuleApiController::class, 'getTrainingReport']);
        Route::get('termination', [EstablishmentModuleApiController::class, 'getTerminationReport']);
        Route::get('warning', [EstablishmentModuleApiController::class, 'getWarningReport']);
    });

    // 15. Attendance Reports (3 Sub-Pages)
    Route::prefix('attendance-report')->group(function () {
        Route::get('attendances', [OperationsModuleApiController::class, 'getDailyAttendances']);
        Route::get('date-wise', [OperationsModuleApiController::class, 'getDateWiseAttendances']);
        Route::get('monthly', [OperationsModuleApiController::class, 'getMonthlyAttendances']);
    });

    // 15b. Leave Reports (4 Sub-Pages)
    Route::prefix('leave-report')->group(function () {
        Route::get('leave', [OperationsModuleApiController::class, 'getLeaveReport']);
        Route::get('leave-history', [OperationsModuleApiController::class, 'getLeaveHistoryReport']);
        Route::get('remaining-leave', [OperationsModuleApiController::class, 'getRemainingLeaveReport']);
        Route::get('remaining-leave-history', [OperationsModuleApiController::class, 'getRemainingLeaveHistoryReport']);
    });

    // 16. Payslip Detail
    Route::get('payroll/payslip/{id}', [PayrollModuleApiController::class, 'getPayslipDetail']);

    Route::prefix('reports')->group(function () {
        Route::get('establishment', [EstablishmentModuleApiController::class, 'getEstablishmentReport']);
        Route::get('attendance', [OperationsModuleApiController::class, 'getAttendanceReport']);
        Route::get('payroll', [PayrollModuleApiController::class, 'getPayrollReport']);
    });

    // 17. Payroll Reports (14 Sub-Pages)
    Route::prefix('payroll-report')->group(function () {
        Route::get('gpf-details', [PayrollModuleApiController::class, 'getGpfDetailsReport']);
        Route::get('gis-deduction', [PayrollModuleApiController::class, 'getGisDeductionReport']);
        Route::get('gpf-monthly', [PayrollModuleApiController::class, 'getGpfMonthlyReport']);
        Route::get('gpf-broad-sheet', [PayrollModuleApiController::class, 'getGpfBroadSheetReport']);
        Route::get('gpf-individual-sheet', [PayrollModuleApiController::class, 'getGpfIndividualSheetReport']);
        Route::get('income-tax', [PayrollModuleApiController::class, 'getIncomeTaxReport']);
        Route::get('nps-deduction', [PayrollModuleApiController::class, 'getNpsDeductionReport']);
        Route::get('salary-statement', [PayrollModuleApiController::class, 'getSalaryStatementReport']);
        Route::post('form16-generate', [PayrollModuleApiController::class, 'generateForm16Report']);
        Route::get('payslips', [PayrollModuleApiController::class, 'getPayslipReport']);
        Route::get('pension', [PayrollModuleApiController::class, 'getPensionReport']);
        Route::get('revenue', [PayrollModuleApiController::class, 'getRevenueReport']);
        Route::get('sunrise-public', [PayrollModuleApiController::class, 'getSunrisePublicReport']);
    });

    // 18. CAS/IQAC Reports
    Route::get('cas-iqac-report/{type}', [EstablishmentModuleApiController::class, 'getCasIqacReport']);

    // 19. Job Extension Approval (Approved, Pending, Rejected)
    Route::get('job-extension', [EstablishmentModuleApiController::class, 'getJobExtensions']);
    Route::post('job-extension/{id}/action', [EstablishmentModuleApiController::class, 'actionJobExtension']);

    // 20. Probation Report
    Route::get('probation', [EstablishmentModuleApiController::class, 'getProbationReport']);

    // 21. Increment Approved
    Route::get('increment-approved', [EstablishmentModuleApiController::class, 'getIncrementApproved']);

    // Healthcheck endpoint to verify API connection from mobile
    Route::get('health', function () {
        return response()->json([
            'status' => 'online',
            'service' => 'VCSG UUHF HRMS Mobile API Suite',
            'version' => 'v2.4.0',
            'timestamp' => now()->toIso8601String(),
        ]);
    });
});

// Root API Healthcheck (accessible at /api/health directly)
Route::get('health', function () {
    return response()->json([
        'status' => 'online',
        'service' => 'VCSG UUHF HRMS API Gateway',
        'version' => 'v2.4.0',
        'timestamp' => now()->toIso8601String(),
    ]);
});
