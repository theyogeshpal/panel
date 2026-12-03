<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\GovermentVaricalAllowted;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class GovermentVaricalAllowtedController extends Controller
{
    public function show($employee_id)
    {
        $data = DB::table('goverment_varical_allowted')
            ->where('employee_id', $employee_id)
            ->select('Goverment_Varical_Allowted', 'status');
    
        return datatables()->of($data)->make(true);
    }

    public function store(Request $request, $employee)
    {
        $request->validate([
            'Goverment_Varical_Allowted' => 'required|numeric|min:0',
        ]);

        // Step 1: Inactivate previous active records of the same employee
        GovermentVaricalAllowted::where('employee_id', $employee)
            ->where('status', 'Active')
            ->update(['status' => 'Inactive']);

        // Step 2: Insert new record with Active status
        GovermentVaricalAllowted::create([
            'employee_id' => $employee,
            'Goverment_Varical_Allowted' => $request->Goverment_Varical_Allowted,
            'status' => 'Active', // Always insert as active
        ]);

        return response()->json(['success' => true]);
    }
}
