<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class Form16LifeInsuranceController extends Controller
{

    public function index()
    {
        $financial_years = DB::table('financial_years')->get();

        $data = DB::table('form_16_life_insurance')
            ->leftjoin('financial_years', 'form_16_life_insurance.financial_year_id', '=', 'financial_years.id')
            ->select('form_16_life_insurance.*', 'financial_years.name as financial_year_name')
            ->where('form_16_life_insurance.employee_id', auth()->user()->id)
            ->get();

        return view('organization.form_16_life_insurance.index', compact('data', 'financial_years'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'financial_year_id' => 'required',
            'name' => 'required',
            'amount' => 'required',

        ]);
        // Check if a Form 16 Life Insurance with the same name and category already exists
        $exists = DB::table('form_16_life_insurance')
        ->where('financial_year_id', $request->financial_year_id)
            ->where('name', $request->name)
            ->where('employee_id', auth()->user()->id)
            ->exists();

        if ($exists) {
                return redirect()->route('form16.life.insurance.index')->with('error', 'Form 16 Life Insurance already exists for this Financial Year.');
            }



        DB::table('form_16_life_insurance')->insert([
            'name' => $request->name,
            'amount' => $request->amount,
            'financial_year_id' => $request->financial_year_id,
            'employee_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.life.insurance.index')->with('success', 'Form 16 Life Insurance added successfully.');
    }
    public function edit($id)
    {
        $financial_years = DB::table('financial_years')->get();

        $data = DB::table('form_16_life_insurance')->where('id', $id)->first();
    
        return view('organization.form_16_life_insurance.edit', compact('data', 'financial_years'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'financial_year_id' => 'required',
            'name' => 'required',
            'amount' => 'required',

        ]);

        // Check if a Form 16 Life Insurance with the same name and category already exists
        $exists = DB::table('form_16_life_insurance')
            ->where('financial_year_id', $request->financial_year_id)
            ->where('name', $request->name)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('form16.life.insurance.index')->with('error', 'Form 16 Life Insurance already exists for this Financial Year.');
        }

        // Update the Indent Book record
        DB::table('form_16_life_insurance')->where('id', $id)->update([
            'name' => $request->name,
            'amount' => $request->amount,
            'financial_year_id' => $request->financial_year_id,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ]);


        return redirect()->route('form16.life.insurance.index')->with('success', 'Form 16 Life Insurance updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('form_16_life_insurance')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('form16.life.insurance.index')->with('success', 'Form 16 Life Insurance deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('form16.life.insurance.index')->with('error', 'Failed to delete Form 16 Life Insurance.');
        }
    }


}
