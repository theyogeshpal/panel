<?php

namespace App\Http\Controllers;

use App\Models\Discipline;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DisciplineController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            return datatables()->of(Discipline::get())
                ->setRowId(function ($discipline) {
                    return $discipline->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-discipline')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-discipline')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.discipline.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-discipline')) {
            $validator = Validator::make(
                $request->only('discipline_name','status'),
                [
                    'discipline_name' => 'required|unique:disciplines,discipline_name',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            
            $data = [];

            $data['discipline_name'] = $request->discipline_name;
            $data['status'] = $request->status;
            
            Discipline::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);

    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Discipline::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('edit-discipline')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('discipline_name','status'),
                [
                    'discipline_name' => 'required|unique:disciplines,discipline_name,' . $id,
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            $data['discipline_name'] = $request->discipline_name;
            $data['status'] = $request->status;

            Discipline::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-discipline')) {
            Discipline::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-discipline')) {

            $discipline_id = $request['disciplineIdArray'];
            $discipline = Discipline::whereIntegerInRaw('id', $discipline_id);
            if ($discipline->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Discipline')])]);
            } else {
                return response()->json(['error' => 'Error selected discipline can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
