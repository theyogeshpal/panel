<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeCertAttestController extends EmployeeCertificateAttestController
{
    public function index()
    {
        return response()->json(['success' => true]);
    }

    public function show(Employee $employee)
    {
        return response()->json(['success' => true]);
    }

    public function edit($id)
    {
        return response()->json(['success' => true]);
    }

    public function update(Request $request)
    {
        return response()->json(['success' => true]);
    }

    public function store(Request $request, $employee)
    {
        return response()->json(['success' => true]);
    }

    public function destroy($id)
    {
        return response()->json(['success' => true]);
    }
}
