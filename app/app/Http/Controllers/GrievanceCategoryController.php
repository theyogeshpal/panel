<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GrievanceCategoryController extends Controller
{

    public function index()
    {
        $data = DB::table('grievance_categories')->orderBy('name')->get();


        return view('organization.grievance-category.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());

        // Validate the input
        $request->validate([
            'name' => 'required',

        ]);

        DB::table('grievance_categories')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('grievance.category.index')->with('success', 'Grievance Category added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('grievance_categories')->where('id', $id)->first();


        return view('organization.grievance-category.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('grievance_categories')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('grievance.category.index')->with('success', 'Grievance Category updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('grievance_categories')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('grievance.category.index')->with('success', 'Grievance Category deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('grievance.category.index')->with('error', 'Failed to delete Grievance Category.');
        }
    }


}
