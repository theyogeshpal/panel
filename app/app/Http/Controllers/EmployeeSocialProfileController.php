<?php

namespace App\Http\Controllers;

use App\Models\Employee;

class EmployeeSocialProfileController extends Controller
{
    public function show(Employee $employee)
    {
        return view('employee.social_profile.index', compact('employee'));
    }
}
