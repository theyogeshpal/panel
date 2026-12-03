<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckDataTable
{
    public function handle(Request $request, Closure $next): Response
    {
        $isDataTableExist = true;

        if (in_array(request()->url(), $this->expectedURL())) {
            $isDataTableExist = false;
        }

        view()->composer([
            'layout.main',
            'layout.client',
        ], function ($view) use ($isDataTableExist) {
            $view->with('isDataTableExist', $isDataTableExist);
        });

        return $next($request);
    }


    protected function expectedURL() : array
    {
        return [
            url('admin/dashboard'),
            url('staff/employees/page/import'),
            url('settings/general_settings'),
            url('settings/mail_setting'),
            url('settings/roles/role-permission/'.$this->getParameter()),
            url('languages/English/translations'),
            url('timesheet/attendances/page/import'),
            url('calendar/hr'),
            url('recruitment/cms'),
            url('clients/overview'),
            url('tickets/'.$this->getParameter()),
            url('project-management/invoices/'.$this->getParameter()),
            url('file_manager/file_config'),
            url('sales/store'),
            url('client/store'),
            url('messages/inbox'),
            url('sales/store/chekout'),
            url('client/store/chekout'),
            url('sales/orders/details/'.$this->getParameter()),
            // NOTE: url('profile') is deliberately NOT in this list. The employee profile
            // page renders ~15 DataTables (Emergency Contact, Qualification, Document,
            // Work Experience, Bank Account, Nominee, Witness, Salary, Leave, Payslip...).
            // Excluding it stopped `layout.main` from loading the DataTables library at
            // all, so `$.fn.DataTable` was undefined, every section's `$(...).DataTable()`
            // threw "$(...).DataTable is not a function", and all those tables stayed
            // permanently empty - even though the JSON endpoints returned rows fine.
            url('addons/'),
            url('employee/dashboard'),
            url('client/dashboard'),
            url('client/contracts/'.$this->getParameter()),
            url('client/proposals/'.$this->getParameter()),
            url('client/estimates/'.$this->getParameter()),
        ];
    }

    protected function getParameter() : string
    {
        $convertedToArray = explode('/',request()->url());
        return end($convertedToArray);
    }

}
