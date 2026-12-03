<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EmployeeSpecializationController extends Controller
{


    public function storeOrUpdate_specialization(Request $request)
    {
        $request->validate([
            'discipline_id' => 'required|array|min:1',
        ]);

        $ids_csv = implode(',', $request->discipline_id);

        $existing = DB::table('employee_specialization')->where('employee_id', auth()->user()->id)->first();

        if ($existing) {
            DB::table('employee_specialization')
                ->where('id', $existing->id)
                ->where('employee_id', auth()->user()->id)
                ->update([
                    'employee_id' => auth()->user()->id,
                    'discipline_id' => $ids_csv,
                    'updated_at' => now()
                ]);
            return redirect()->to(route('Present.Position') . '#Specialization')->with('success', 'Specialization updated successfully!');
        } else {
            DB::table('employee_specialization')
                ->insert([
                    'employee_id' => auth()->user()->id,
                    'discipline_id' => $ids_csv,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);
            return redirect()->to(route('Present.Position') . '#Specialization')->with('success', 'Specialization added successfully!');
        }
    }

    public function storeOrUpdate_teaching_experience(Request $request)
    {
        $request->validate([
            'pg_year' => 'nullable',
            'ug_year' => 'nullable',
            'phd_year' => 'nullable',
        ]);


        $existing = DB::table('employee_teaching_experience')->where('employee_id',auth()->user()->id)->first();

        if ($existing) {
            DB::table('employee_teaching_experience')
                ->where('id', $existing->id)
                ->update([
                    'pg_year' => $request->pg_year,
                    'ug_year' => $request->ug_year,
                    'phd_year' => $request->phd_year,
                    'employee_id' => auth()->user()->id,
                    'updated_at' => now()
                ]);
            return redirect()->to(route('Present.Position') . '#TeachingExperience')->with('success', 'Teaching Experience updated successfully!');
        } else {
            DB::table('employee_teaching_experience')
                ->insert([
                    'pg_year' => $request->pg_year,
                    'ug_year' => $request->ug_year,
                    'phd_year' => $request->phd_year,
                    'employee_id' => auth()->user()->id,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);
            return redirect()->to(route('Present.Position') . '#TeachingExperience')->with('success', 'Teaching Experience added successfully!');
        }
    }
}

