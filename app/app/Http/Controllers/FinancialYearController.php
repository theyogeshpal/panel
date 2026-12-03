<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FinancialYearController extends Controller
{

    public function index()
    {
        $data = DB::table('financial_years')->get();

        return view('organization.financial-year.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',

        ]);
        // Check if a Financial Year with the same name and category already exists
        $exists = DB::table('financial_years')
            ->where('name', $request->name)
            ->exists();

        if ($exists) {
            return redirect()->route('financial.year.index')->with('error', 'Financial Year already exists for this category.');
        }



        DB::table('financial_years')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('financial.year.index')->with('success', 'Financial Year added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('financial_years')->where('id', $id)->first();
    
        return view('organization.financial-year.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);

        // Check if a Financial Year with the same name and category already exists
        $exists = DB::table('financial_years')
            ->where('name', $request->name)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('financial.year.index')->with('error', 'Financial Year already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('financial_years')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('financial.year.index')->with('success', 'Financial Year updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('financial_years')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('financial.year.index')->with('success', 'Financial Year deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('financial.year.index')->with('error', 'Failed to delete Financial Year.');
        }
    }


}
