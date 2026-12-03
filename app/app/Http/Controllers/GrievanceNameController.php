<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GrievanceNameController extends Controller
{

    public function index()
    {
        $data = DB::table('grievance_names')
            ->join('grievance_categories', 'grievance_names.grievance_category_id', '=', 'grievance_categories.id')
            ->select('grievance_names.*', 'grievance_categories.name as grievance_category_name', 'grievance_names.grievance_category_id')
            ->orderBy('grievance_names.name') // Only order by grievance_names.name alphabetically
            ->get()
            ->groupBy('grievance_category_name');


        $grievance_categories = DB::table('grievance_categories')->orderBy('name')->get();

        return view('organization.grievance-name.index', compact('data', 'grievance_categories'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
            'grievance_category_id' => 'required',

        ]);
        // Check if a Grievance Name with the same name and category already exists
        $exists = DB::table('grievance_names')
            ->where('name', $request->name)
            ->where('grievance_category_id', $request->grievance_category_id)
            ->exists();

        if ($exists) {
            return redirect()->route('grievance.name.index')->with('error', 'Grievance Name already exists for this category.');
        }



        DB::table('grievance_names')->insert([
            'name' => $request->name,
            'grievance_category_id' => $request->grievance_category_id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('grievance.name.index')->with('success', 'Grievance Name added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('grievance_names')->where('id', $id)->first();
        $grievance_categories = DB::table('grievance_categories')->orderBy('name')->get();

        return view('organization.grievance-name.edit', compact('data', 'grievance_categories'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
            'grievance_category_id' => 'required',
        ]);

        // Check if a Grievance Name with the same name and category already exists
        $exists = DB::table('grievance_names')
            ->where('name', $request->name)
            ->where('grievance_category_id', $request->grievance_category_id)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('grievance.name.index')->with('error', 'Grievance Name already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('grievance_names')->where('id', $id)->update([
            'name' => $request->name,
            'grievance_category_id' => $request->grievance_category_id,
            'updated_at' => now(),
        ]);


        return redirect()->route('grievance.name.index')->with('success', 'Grievance Name updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('grievance_names')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('grievance.name.index')->with('success', 'Grievance Name deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('grievance.name.index')->with('error', 'Failed to delete Grievance Name.');
        }
    }


}
