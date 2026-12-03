<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

class CheckOrganizationPages extends Command
{
    protected $signature = 'check:organization';
    protected $description = 'Check all Organization pages for errors';

    public function handle()
    {
        $admin = User::where('role_users_id', 1)->first() ?? User::first();
        auth()->login($admin);

        $namedRoutes = [
            'Additional Charge Type' => 'additional-charge-type.index',
            'Allowances' => 'allowence.index',
            'Announcement' => 'announcements.index',
            'Announcement Types' => 'announcement-types.index',
            'College Donation' => 'college_donation.index',
            'Category' => 'category.index',
            'Department' => 'departments.index',
            'Deduction' => 'deduction.index',
            'Designation' => 'designations.index',
            'Specialization/Expert' => 'discipline.index',
            'DA' => 'da.index',
            'Employee Category' => 'employee-type.index',
            'Family Relation' => 'family_relation.index',
            'GPF Interest Rate' => 'gpf_interest_rate.index',
            'Grade Pays' => 'grade_pays.index',
            'Grade Pay Value' => 'gradepayvalues.index',
            'Grievance Category' => 'grievance.category.index',
            'Grievance Name' => 'grievance.name.index',
            'Grievance Committee' => 'grievance-committee-members.index',
            'Colleges' => 'colleges.index',
            'Locations' => 'locations.index',
            'Leave Policy' => 'leave-policy.index',
            'Holidays' => 'holidays.index',
            'Office Shift' => 'office_shift.index',
            'Pay Commission' => 'paycommission.index',
            'Recovery' => 'recovery.index',
            'Special Allowance' => 'special_allowence.index',
            'Special Deduction' => 'special_deduction.index',
            'Sub Category' => 'subcategory.index',
            'SAR Admin Resp' => 'sar.administrative.responsbilities.index',
            'SAR Exam Duties' => 'sar.exam.duties.assigned.index',
            'Tax Rebate Donation' => 'donation.index',
            'Title/Prefix' => 'prefix.index',
            'Hobbies' => 'hobbies.index',
            'Financial Year' => 'financial.year.index',
            'Form 16 Master' => 'form16.master.index',
            'Form 16 Life Insurance' => 'form16.life.insurance.index',
            'Form 16 Standard Deduction' => 'form16.standard.deduction.index',
            'Form 16 Limit' => 'form16.limit.index',
            'Form 16 New Tax Slab' => 'form16.new.tax.regime.slab.index',
            'Form 16 Old Tax Slab' => 'form16.old.tax.regime.slab.index',
            'Leave Approval Authority' => 'authority.leave_approval_authority.index',
            'GPF Approval Authority' => 'gpf.withdraw.approval.authority.index',
            'Increment Offer Authority' => 'increament.offer.approval.authority.index',
            'Resignation Authority' => 'resignation_approval_authority.index',
            'College Head' => 'college.head.index',
            'Department Head' => 'department.head.index',
            'Logistic Complaint Auth' => 'logistic.complaint.authority.index',
        ];

        $this->info("Checking " . count($namedRoutes) . " Organization pages...\n");

        $passCount = 0;
        $failCount = 0;

        foreach ($namedRoutes as $title => $routeName) {
            if (!Route::has($routeName)) {
                $this->warn("[MISSING ROUTE] $title ($routeName)");
                $failCount++;
                continue;
            }

            try {
                $url = route($routeName, [], false);
                $req = Request::create($url, 'GET');
                $req->setUserResolver(function () use ($admin) {
                    return $admin;
                });

                $response = app()->handle($req);
                $status = $response->getStatusCode();

                if ($status >= 200 && $status < 400) {
                    $this->line("<info>[PASS $status]</info> $title ($url)");
                    $passCount++;
                } else {
                    $this->error("[FAIL $status] $title ($url)");
                    $failCount++;
                }
            } catch (\Throwable $e) {
                $this->error("[EXCEPTION] $title: " . $e->getMessage() . " at " . basename($e->getFile()) . ":" . $e->getLine());
                $failCount++;
            }
        }

        $this->info("\n=================================");
        $this->info("Passed: $passCount | Failed: $failCount");
        $this->info("=================================");
    }
}
