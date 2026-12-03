<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TypeOfTraningController extends Controller
{

    public function index()
    {
        $type_of_tranings = DB::table('type_of_tranings')->orderBy('type_of_tranings.id', 'DESC')->get();


        return view('traning-master.type-of-traning.index', compact('type_of_tranings'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('type_of_tranings')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.type_of_traning.index')->with('success', 'Type of Traning added successfully.');
    }
    public function edit($id)
    {

        $type_of_traning = DB::table('type_of_tranings')->where('id', $id)->first();


        return view('traning-master.type-of-traning.edit', compact('type_of_traning'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('type_of_tranings')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('traning.master.type_of_traning.index')->with('success', 'Type of Traning updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('type_of_tranings')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('traning.master.type_of_traning.index')->with('success', 'Type of Traning deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('traning.master.type_of_traning.index')->with('error', 'Failed to delete Type of Traning.');
        }
    }


}
